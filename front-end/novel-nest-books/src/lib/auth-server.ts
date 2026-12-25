import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { supabase } from '@/lib/supabase';

type DbUser = typeof users.$inferSelect;

/**
 * The signed-in person, taken from the access token and never from the request body.
 * Their profile row is created on first use, always as a reader. Higher roles are only
 * ever given directly in the database.
 */
export async function getRequestUser(request: Request): Promise<DbUser | null> {
  const token = request.headers.get('Authorization')?.split(' ')[1];
  if (!token) return null;

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user?.email) return null;

  const findRow = () => db.query.users.findFirst({ where: eq(users.id, user.id) });
  const existing = await findRow();
  if (existing) return existing;

  const name = user.user_metadata?.name;
  await db
    .insert(users)
    .values({
      id: user.id,
      email: user.email.toLowerCase(),
      passwordHash: 'supabase-managed', // Supabase holds the real password
      name: typeof name === 'string' ? name : null,
      role: 'user',
    })
    .onConflictDoNothing(); // Two requests can race on the first visit
  return (await findRow()) ?? null;
}

/** Resolves to the user, or to the error response to send back. */
export async function requireRole(request: Request, roles: string[]): Promise<DbUser | NextResponse> {
  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!roles.includes(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  return user;
}
