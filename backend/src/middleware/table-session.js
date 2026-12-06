import { createHash } from 'node:crypto';
import { TableSession } from '../models.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const requireTableSession = asyncHandler(async (req, _res, next) => {
  const token = req.get('x-table-session');
  if (!token || token.length > 100) throw new AppError('An active table session is required', 401);

  const tokenHash = createHash('sha256').update(token).digest('hex');
  const session = await TableSession.findOne({
    tokenHash,
    status: 'active',
    expiresAt: { $gt: new Date() },
  }).select('+tokenHash');
  if (!session) {
    await TableSession.updateOne(
      { tokenHash, status: 'active', expiresAt: { $lte: new Date() } },
      { $set: { status: 'expired', closedAt: new Date() } },
    );
    throw new AppError('The table session is invalid or has expired', 401);
  }
  req.tableSession = session;
  next();
});
