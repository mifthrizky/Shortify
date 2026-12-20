import { eq } from 'drizzle-orm';
import { db } from '../../config/db.js';
import { users, type NewUser, type User } from '../../db/schema.js';

export const authRepository = {
  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return user;
  },

  async findById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return user;
  },

  async create(data: NewUser): Promise<User> {
    const [created] = await db.insert(users).values(data).returning();
    if (!created) {
      throw new Error('Failed to insert user');
    }
    return created;
  },
};
