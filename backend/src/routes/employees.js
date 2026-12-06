import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { AuditLog, Employee, User } from '../models.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { hashPassword } from '../utils/password.js';
import { createOtp, hashOtp } from '../utils/otp.js';
import { sendOtpEmail } from '../services/email.js';
import { disconnectUserSockets } from '../socket.js';

const router = Router();
const emailSchema = z.string().email().max(254).transform((value) => value.toLowerCase());
const schema = (body, params = z.object({})) => z.object({ body, params, query: z.object({}) });
const employeeRoles = ['manager', 'waiter', 'chef', 'cashier'];
const employeeView = (employee) => ({
  id: employee.id,
  employeeNumber: employee.employeeNumber,
  jobTitle: employee.jobTitle,
  hiredAt: employee.hiredAt,
  user: employee.user && { id: employee.user.id, name: employee.user.name, email: employee.user.email, role: employee.user.role, status: employee.user.status, emailVerifiedAt: employee.user.emailVerifiedAt },
});

router.use(authenticate);

router.get('/', authorize('administrator', 'manager'), asyncHandler(async (_req, res) => {
  const employees = await Employee.find().populate('user', 'name email role status emailVerifiedAt').sort({ createdAt: -1 });
  res.json({ employees: employees.map(employeeView) });
}));

router.post(
  '/',
  authorize('administrator'),
  validate(schema(z.object({
    name: z.string().trim().min(2).max(100),
    email: emailSchema,
    role: z.enum(employeeRoles),
    employeeNumber: z.string().trim().min(1).max(40),
    jobTitle: z.string().trim().max(80).optional(),
  }))),
  asyncHandler(async (req, res) => {
    const data = req.validated.body;
    if (await User.exists({ email: data.email })) throw new AppError('An account already exists for that email', 409);
    if (await Employee.exists({ employeeNumber: data.employeeNumber })) throw new AppError('Employee number already exists', 409);

    const code = createOtp();
    const user = await User.create({
      name: data.name,
      email: data.email,
      role: data.role,
      status: 'pending',
      passwordHash: await hashPassword(randomBytes(32).toString('base64url')),
      emailVerificationCodeHash: hashOtp(code),
      emailVerificationExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });
    try {
      const employee = await Employee.create({
        user: user.id,
        employeeNumber: data.employeeNumber,
        jobTitle: data.jobTitle,
      });
      await sendOtpEmail(user.email, code, 'invite');
      await AuditLog.create({
        actor: req.user.id,
        action: 'employee.created',
        targetType: 'Employee',
        targetId: employee.id,
        details: { role: data.role },
      });
      res.status(201).json({ employee: employeeView({ ...employee.toObject(), user }), message: 'Staff invitation sent. Approve access after the employee verifies their email.' });
    } catch (error) {
      await Promise.all([Employee.deleteOne({ user: user.id }), User.deleteOne({ _id: user.id })]);
      throw error;
    }
  }),
);

router.patch(
  '/:id/approve',
  authorize('administrator'),
  validate(schema(z.object({}), z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }))),
  asyncHandler(async (req, res) => {
    const employee = await Employee.findById(req.validated.params.id).populate('user', 'name email role status emailVerifiedAt');
    if (!employee) throw new AppError('Employee not found', 404);
    if (!employee.user.emailVerifiedAt) throw new AppError('Employee must verify their email before approval', 409);
    employee.user.status = 'active';
    await employee.user.save();
    await AuditLog.create({ actor: req.user.id, action: 'employee.approved', targetType: 'Employee', targetId: employee.id });
    res.json({ employee: employeeView(employee) });
  }),
);

router.patch(
  '/:id/status',
  authorize('administrator'),
  validate(schema(z.object({ status: z.literal('suspended') }), z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }))),
  asyncHandler(async (req, res) => {
    const employee = await Employee.findById(req.validated.params.id).populate('user', 'name email role status emailVerifiedAt');
    if (!employee) throw new AppError('Employee not found', 404);
    employee.user.status = req.validated.body.status;
    await employee.user.save();
    disconnectUserSockets(employee.user.id);
    await AuditLog.create({ actor: req.user.id, action: `employee.${req.validated.body.status}`, targetType: 'Employee', targetId: employee.id });
    res.json({ employee: employeeView(employee) });
  }),
);

export default router;
