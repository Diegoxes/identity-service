import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { generateToken } from '@smarthome/shared-jwt';
import type { DbPool } from '../db/pool.js';
import { InventoryCoreClient } from '../clients/invcore.js';
import type { AuthMeResponse, AuthResponse, UserRow } from '../types.js';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function findUserWithRole(pool: DbPool, userId: string): Promise<UserRow | null> {
  const { rows } = await pool.query<UserRow>(
    `SELECT u.id, u.email, u.password, u.name, u.whatsapp_number, u.role_id, r.name AS role_name
     FROM users u
     LEFT JOIN roles r ON r.id = u.role_id
     WHERE u.id = $1`,
    [userId],
  );
  return rows[0] ?? null;
}

export class AuthService {
  constructor(
    private readonly pool: DbPool,
    private readonly invcore: InventoryCoreClient,
    private readonly jwtSecret: string,
  ) {}

  async register(req: {
    email: string;
    password: string;
    name: string;
    whatsappNumber?: string;
  }): Promise<AuthResponse> {
    const email = normalizeEmail(req.email);
    const exists = await this.pool.query('SELECT 1 FROM users WHERE LOWER(email) = $1', [email]);
    if (exists.rowCount) {
      throw new Error('Email already registered');
    }

    const id = randomUUID();
    const hash = await bcrypt.hash(req.password, 10);
    await this.pool.query(
      `INSERT INTO users (id, email, password, name, whatsapp_number, role_id, created_at)
       VALUES ($1, $2, $3, $4, $5, NULL, NOW())`,
      [id, email, hash, req.name.trim(), req.whatsappNumber?.trim() ?? null],
    );

    const user = await findUserWithRole(this.pool, id);
    if (!user) throw new Error('Usuario recién creado no encontrado');
    return this.buildAuthResponse(user);
  }

  async login(req: { email: string; password: string }): Promise<AuthResponse> {
    const email = normalizeEmail(req.email);
    const { rows } = await this.pool.query<UserRow>(
      `SELECT u.id, u.email, u.password, u.name, u.whatsapp_number, u.role_id, r.name AS role_name
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       WHERE LOWER(u.email) = $1`,
      [email],
    );
    const user = rows[0];
    if (!user || !(await bcrypt.compare(req.password, user.password))) {
      throw new Error('Invalid credentials');
    }
    return this.buildAuthResponse(user);
  }

  async me(userId: string): Promise<AuthMeResponse> {
    const user = await findUserWithRole(this.pool, userId);
    if (!user) throw new Error('User not found');
    return this.buildAuthMeResponse(user);
  }

  private async buildAuthResponse(user: UserRow): Promise<AuthResponse> {
    const me = await this.buildAuthMeResponse(user);
    const token = generateToken(
      this.jwtSecret,
      user.id,
      user.email,
      me.platformRole,
      me.orgId,
      me.orgRole,
    );
    return { token, ...me };
  }

  private async buildAuthMeResponse(user: UserRow): Promise<AuthMeResponse> {
    const membership = await this.invcore.getMembership(user.id);
    const platformRole = user.role_name;
    const isPlatformOwner = platformRole === 'PLATFORM_OWNER';
    const orgRole = isPlatformOwner ? null : membership?.orgRole ?? null;
    const orgId = isPlatformOwner ? null : membership?.orgId ?? null;
    const orgStatus = isPlatformOwner ? null : membership?.orgStatus ?? null;
    const displayRole = platformRole ?? orgRole ?? 'PENDING';
    const grantPermissions = isPlatformOwner || orgStatus === 'ACTIVE';

    return {
      userId: user.id,
      name: user.name,
      email: user.email,
      role: displayRole,
      platformRole: platformRole ?? null,
      orgRole,
      orgId,
      orgStatus,
      needsOnboarding: orgId == null && platformRole !== 'PLATFORM_OWNER',
      permissions: grantPermissions ? await this.invcore.getPermissions(user.id) : [],
    };
  }
}

export class PasswordResetService {
  constructor(private readonly pool: DbPool) {}

  async requestReset(req: { email: string }) {
    await this.pool.query('SELECT 1 FROM users WHERE LOWER(email) = $1', [
      normalizeEmail(req.email),
    ]);
    return {
      message: 'Si el email existe, recibirás instrucciones para restablecer tu contraseña.',
    };
  }
}
