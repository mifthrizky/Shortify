import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env.js';
import type { User } from '../../db/schema.js';
import { AppError } from '../../lib/errors.js';
import { authRepository } from './auth.repository.js';
import type { LoginInput, RegisterInput } from './auth.validator.js';

const BCRYPT_ROUNDS = 10;
// Pre-computed dummy bcrypt hash used to equalize login timing when email is not found
const DUMMY_HASH = '$2a$10$CwTycUXWue0Thq9StjUM0uJ8pA2E9l1S5J3E1pF9Q6pZ3sB1k7K2G';

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}

function signAuthToken(user: User): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    subject: String(user.id),
  };
  return jwt.sign({ email: user.email }, env.JWT_SECRET, options);
}

function isPgUniqueViolation(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const code = (err as { code?: string; cause?: { code?: string } }).code;
  const causeCode = (err as { cause?: { code?: string } }).cause?.code;
  return code === '23505' || causeCode === '23505';
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await authRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    let createdUser: User;
    try {
      createdUser = await authRepository.create({
        name: input.name,
        email: input.email,
        passwordHash,
      });
    } catch (err) {
      if (isPgUniqueViolation(err)) {
        throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
      }
      throw err;
    }

    const token = signAuthToken(createdUser);
    return {
      user: toPublicUser(createdUser),
      token,
    };
  },

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await authRepository.findByEmail(input.email);
    const hashToCompare = user?.passwordHash ?? DUMMY_HASH;
    const isValid = await bcrypt.compare(input.password, hashToCompare);

    if (!user || !isValid) {
      // Uniform error message to prevent user enumeration (FR-A2)
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid email or password');
    }

    const token = signAuthToken(user);
    return {
      user: toPublicUser(user),
      token,
    };
  },

  async getMe(userId: number): Promise<PublicUser> {
    const user = await authRepository.findById(userId);
    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'User account no longer exists');
    }
    return toPublicUser(user);
  },
};
