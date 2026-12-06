import { AuthRefreshToken, AuthSession } from './models.js';
import { deleteUserActionTokens } from './action-tokens.js';
import { Customer, User } from '../models.js';
import { updateAuthUser } from './identity.js';

export async function createAuthIdentity({
  name,
  email,
  phone = null,
  passwordHash = null,
  googleSubject = null,
  role,
  status,
  termsAcceptedAt = null,
  ownerApplication,
}) {
  const mongoUser = await User.create({
    name,
    email: email.toLowerCase(),
    phone,
    passwordHash,
    googleSubject,
    role,
    status,
    termsAcceptedAt,
    ...(ownerApplication ? {
      ownerApplication: {
        ...ownerApplication,
        status: 'pending',
        submittedAt: new Date(),
      },
    } : {}),
  });

  try {
    if (role === 'customer') await Customer.create({ user: mongoUser.id });
    return mongoUser;
  } catch (error) {
    await Promise.all([
      Customer.deleteOne({ user: mongoUser.id }),
      User.deleteOne({ _id: mongoUser.id }),
    ]);
    throw error;
  }
}

export async function deleteAuthIdentity(user) {
  const userId = user.id;
  await Promise.all([
    AuthRefreshToken.deleteMany({ user: userId }),
    AuthSession.deleteMany({ user: userId }),
    deleteUserActionTokens(userId),
    Customer.deleteOne({ user: userId }),
    User.deleteOne({ _id: userId }),
  ]);
}

export async function updateAuthIdentity(user, changes) {
  const updatedUser = await updateAuthUser(user.id, changes);
  if (!updatedUser) throw new Error('Authentication identity no longer exists');
  return updatedUser;
}
