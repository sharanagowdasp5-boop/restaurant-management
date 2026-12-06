import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { AuditLog, Employee, User } from '../models.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { hashPassword } from '../utils/password.js';
import { disconnectUserSockets } from '../socket.js';
import { createAuthIdentity, deleteAuthIdentity, updateAuthIdentity } from '../auth/identity-store.js';
import { findAuthUserByEmail, findAuthUserById } from '../auth/identity.js';
import { issueInvitationToken } from '../auth/action-tokens.js';
import { assertEmailDeliveryConfigured, sendInvitationEmail } from '../services/email.js';

const router = Router();
const emailSchema = z.string().email().max(254).transform((value) => value.toLowerCase());
const schema = (body, params = z.object({})) => z.object({ body, params, query: z.object({}) });
const employeeRoles = ['manager', 'waiter', 'chef', 'cashier'];
const employeeView = (employee) => ({
  id: employee.id,
  employeeNumber: employee.employeeNumber,
  jobTitle: employee.jobTitle,
  hiredAt: employee.hiredAt,
  user: employee.user && { id: employee.user.id, name: employee.user.name, email: employee.user.email, role: employee.user.role, status: employee.user.status },
});

router.use(authenticate);

router.get('/', authorize('administrator', 'owner', 'manager'), asyncHandler(async (_req, res) => {
  const employees = await Employee.find().populate('user', 'name email role status').sort({ createdAt: -1 });
  res.json({ employees: employees.map(employeeView) });
}));

router.post(
  '/',
  authorize('administrator', 'owner', 'manager'),
  validate(schema(z.object({
    name: z.string().trim().min(2).max(100),
    email: emailSchema,
    role: z.enum(employeeRoles),
    employeeNumber: z.string().trim().min(1).max(40),
    jobTitle: z.string().trim().max(80).optional(),
  }))),
  asyncHandler(async (req, res) => {
    const data = req.validated.body;
    if (await findAuthUserByEmail(data.email) || await User.exists({ email: data.email })) {
      throw new AppError('An account already exists for that email', 409);
    }
    if (await Employee.exists({ employeeNumber: data.employeeNumber })) throw new AppError('Employee number already exists', 409);
    assertEmailDeliveryConfigured();

    let user;
    try {
      user = await createAuthIdentity({
        name: data.name,
        email: data.email,
        role: data.role,
        status: 'pending',
        passwordHash: await hashPassword(randomBytes(32).toString('base64url')),
      });
    } catch (error) {
      if (error?.code === 11000) {
        throw new AppError('An account already exists for that email', 409);
      }
      throw error;
    }
    try {
      const employee = await Employee.create({
        user: user.id,
        employeeNumber: data.employeeNumber,
        jobTitle: data.jobTitle,
      });
      const token = await issueInvitationToken(user.id, 'staff_invite');
      await sendInvitationEmail(user.email, token, user.role);
      await AuditLog.create({
        actor: req.user.id,
        action: 'employee.created',
        targetType: 'Employee',
        targetId: employee.id,
        details: { role: data.role },
      });
      res.status(201).json({ employee: employeeView({ ...employee.toObject(), user }), message: 'Staff invitation link sent. Approve access after the employee accepts it.' });
    } catch (error) {
      await Employee.deleteOne({ user: user.id });
      await deleteAuthIdentity(user);
      throw error;
    }
  }),
);

router.patch(
  '/:id/approve',
  authorize('administrator', 'owner'),
  validate(schema(z.object({}), z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }))),
  asyncHandler(async (req, res) => {
    const employee = await Employee.findById(req.validated.params.id).populate('user', 'name email role status');
    if (!employee) throw new AppError('Employee not found', 404);
    const authUser = await findAuthUserById(employee.user.id);
    if (!authUser) throw new AppError('Authentication identity is not linked to this employee', 409);
    await updateAuthIdentity(authUser, { status: 'active' });
    employee.user.status = 'active';
    await AuditLog.create({ actor: req.user.id, action: 'employee.approved', targetType: 'Employee', targetId: employee.id });
    res.json({ employee: employeeView(employee) });
  }),
);

router.patch(
  '/:id/status',
  authorize('administrator', 'owner'),
  validate(schema(z.object({ status: z.literal('suspended') }), z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }))),
  asyncHandler(async (req, res) => {
    const employee = await Employee.findById(req.validated.params.id).populate('user', 'name email role status');
    if (!employee) throw new AppError('Employee not found', 404);
    const authUser = await findAuthUserById(employee.user.id);
    if (!authUser) throw new AppError('Authentication identity is not linked to this employee', 409);
    await updateAuthIdentity(authUser, { status: req.validated.body.status });
    employee.user.status = req.validated.body.status;
    disconnectUserSockets(employee.user.id);
    await AuditLog.create({ actor: req.user.id, action: `employee.${req.validated.body.status}`, targetType: 'Employee', targetId: employee.id });
    res.json({ employee: employeeView(employee) });
  }),
);

export default router;
