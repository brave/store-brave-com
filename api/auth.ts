/*
Welcome to the auth file! Here we have put a config to do basic auth in Keystone.

`createAuth` is an implementation for an email-password login out of the box.
`jwtSessions` is a base implementation of session logic.

For more on auth, check out: https://keystonejs.com/docs/config/auth
*/

import { createAuth, jwtSessions } from '@keystone-6/auth';
import type { Context, Lists } from './generated/keystone/types';

declare module './generated/keystone/types' {
  interface Session {
    user: Pick<Lists.User.Item, 'id' | 'name'>;
  }
}

let sessionSecret = process.env.SESSION_SECRET;

// Here is a best practice! It's fine to not have provided a session secret in dev,
// however it should always be there in production.
if (!sessionSecret) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The SESSION_SECRET environment variable must be set in production');
  } else {
    sessionSecret = '-- DEV COOKIE SECRET; CHANGE ME --';
  }
}

// This defines how long people will remain logged in for.
// This will get refreshed when they log back in.
const sessionMaxAge = 60 * 60 * 24 * 30; // 30 days

const sessionStrategy = jwtSessions({
  maxAge: sessionMaxAge,
  secret: sessionSecret
});

export async function getSession({ context }: { context: Context }) {
  const token = await sessionStrategy.get({ context });
  if (!token) return;

  const user = await context.sudo().db.User.findOne({
    where: { id: token.sub },
    select: { name: true }
  });

  return user ? { user } : undefined;
}

// Here we define how auth relates to our schemas.
// What we are saying here is that we want to use the list `User`, and to log in
// we will need their email and password.
export const { withAuth } = createAuth<Lists.User.TypeInfo>({
  listKey: 'User',
  identityField: 'email',
  passwordField: 'password',
  sessionStrategy,
  getAuthenticatedItemId: context => context.session?.user.id
});
