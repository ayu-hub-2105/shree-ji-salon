import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

function isConfiguredAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const configured = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  // Allow explicitly configured admin emails or the initial workspace owner email
  const ownerFallback = ['ayush2121raj@gmail.com'];
  return configured.includes(normalized) || ownerFallback.includes(normalized);
}

export async function getOrCreateUser(uid: string, email: string, name = '') {
  try {
    const existingAdmins = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'))
      .limit(1);

    const shouldBeAdmin = isConfiguredAdminEmail(email) || existingAdmins.length === 0;

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      const targetRole = existing[0].role === 'admin' || shouldBeAdmin ? 'admin' : 'customer';
      const updated = await db
        .update(users)
        .set({
          email,
          name: name || existing[0].name,
          role: targetRole,
        })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }

    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name,
        role: shouldBeAdmin ? 'admin' : 'customer',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          name,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user synchronization failed:', error);
    throw new Error('Unable to verify user account.', { cause: error });
  }
}
