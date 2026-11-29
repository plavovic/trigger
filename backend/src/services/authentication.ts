import bcrypt from 'bcryptjs';
import { orm } from '../db';
import { ApiError } from '../errors';
import { publicUser, dummyPasswordHash } from '../auth';
import { registerBody, loginBody } from '../validation';
export async function register(body: unknown) {
  const { password, ...data } = registerBody.parse(body);
  return orm.User.select('id', 'email', 'firstName', 'lastName', 'role').create({ ...data, passwordHash: await bcrypt.hash(password, 12) });
}
export async function login(body: unknown) {
  const data = loginBody.parse(body);
  const user = await orm.User.where({ email: data.email }).first();
  const valid = await bcrypt.compare(data.password, user?.passwordHash ?? dummyPasswordHash);
  if (!user || !valid) throw new ApiError(401, 'Invalid email or password');
  const { id, email, firstName, lastName, role } = user;
  return { id, email, firstName, lastName, role };
}
