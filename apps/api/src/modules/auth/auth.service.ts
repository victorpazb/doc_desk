import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { prisma } from '@doc-desk/prisma';
import { env } from '@/config/env';
import { UnauthorizedError } from '@/shared/errors';

const REFRESH_BYTES = 48;

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export class AuthService {
  constructor(private readonly app: FastifyInstance) {}

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.active) throw new UnauthorizedError('Credenciais inválidas');

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedError('Credenciais inválidas');

    const tokens = await this.issueTokens(user.id, user.organizationId, user.role);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
      },
    };
  }

  async refresh(refreshToken: string) {
    const tokenHash = hashToken(refreshToken);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedError('Refresh token inválido');
    }

    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(
      stored.user.id,
      stored.user.organizationId,
      stored.user.role
    );
  }

  async logout(refreshToken: string) {
    const tokenHash = hashToken(refreshToken);
    await prisma.refreshToken
      .update({
        where: { tokenHash },
        data: { revokedAt: new Date() },
      })
      .catch(() => null);
  }

  private async issueTokens(
    userId: string,
    organizationId: string,
    role: string // ADMIN | DOCTOR | ASSISTANT (String no banco — SQLite não tem enum)
  ) {
    const accessToken = this.app.jwt.sign({
      sub: userId,
      org: organizationId,
      role: role as 'ADMIN' | 'DOCTOR' | 'ASSISTANT',
    });

    const refreshToken = crypto.randomBytes(REFRESH_BYTES).toString('hex');
    const tokenHash = hashToken(refreshToken);

    await prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: new Date(
          Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000
        ),
      },
    });

    return { accessToken, refreshToken };
  }
}
