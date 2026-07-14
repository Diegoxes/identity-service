import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { DbPool } from '../db/pool.js';
import { InventoryCoreClient } from '../clients/invcore.js';
import type { AdminUserRowDto, UserRow } from '../types.js';

const ORG_ROLE_NAMES = new Set(['MANAGER', 'MEMBER', 'VIEWER']);
const PLATFORM_OWNER = 'PLATFORM_OWNER';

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

export class AdminUserService {
  constructor(
    private readonly pool: DbPool,
    private readonly invcore: InventoryCoreClient,
  ) {}

  async listUsers(): Promise<AdminUserRowDto[]> {
    const { rows } = await this.pool.query<UserRow>(
      `SELECT u.id, u.email, u.password, u.name, u.whatsapp_number, u.role_id, r.name AS role_name
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       ORDER BY u.created_at NULLS LAST, u.email`,
    );
    return Promise.all(rows.map(u => this.toRowDto(u)));
  }

  async createUser(req: {
    email: string;
    password: string;
    name: string;
    roleId: number;
    whatsappNumber?: string;
    organizationId?: string;
  }): Promise<AdminUserRowDto> {
    const email = normalizeEmail(req.email);
    const exists = await this.pool.query('SELECT 1 FROM users WHERE LOWER(email) = $1', [email]);
    if (exists.rowCount) throw new Error('Email already registered');

    const roleResult = await this.pool.query<{ id: number; name: string }>(
      'SELECT id, name FROM roles WHERE id = $1',
      [req.roleId],
    );
    const role = roleResult.rows[0];
    if (!role) throw new Error('Rol not found');

    if (role.name === PLATFORM_OWNER) {
      if (req.organizationId?.trim()) {
        throw new Error('PLATFORM_OWNER no pertenece a una organización; no indiques organizationId');
      }
    } else if (ORG_ROLE_NAMES.has(role.name)) {
      if (!req.organizationId?.trim()) {
        throw new Error(
          `Debes seleccionar una organización para el rol ${role.name}. MANAGER, MEMBER y VIEWER operan dentro de una empresa.`,
        );
      }
    } else {
      throw new Error(`Rol no soportado para creación: ${role.name}`);
    }

    const id = randomUUID();
    const hash = await bcrypt.hash(req.password, 10);
    await this.pool.query(
      `INSERT INTO users (id, email, password, name, whatsapp_number, role_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [
        id,
        email,
        hash,
        req.name.trim(),
        req.whatsappNumber?.trim() ?? null,
        role.name === PLATFORM_OWNER ? role.id : null,
      ],
    );

    if (ORG_ROLE_NAMES.has(role.name)) {
      await this.invcore.createOrgMember({
        userId: id,
        organizationId: req.organizationId!.trim(),
        orgRole: role.name,
      });
    }

    const user = await findUserWithRole(this.pool, id);
    if (!user) throw new Error('Usuario no encontrado tras crear');
    return this.toRowDto(user);
  }

  async updateUserRole(
    userId: string,
    req: { roleId: number; organizationId?: string },
  ): Promise<void> {
    const roleResult = await this.pool.query<{ id: number; name: string }>(
      'SELECT id, name FROM roles WHERE id = $1',
      [req.roleId],
    );
    const newRole = roleResult.rows[0];
    if (!newRole) throw new Error('Rol not found');

    const user = await findUserWithRole(this.pool, userId);
    if (!user) throw new Error('User not found');

    const previousPlatform = user.role_name;
    if (previousPlatform === PLATFORM_OWNER && newRole.name !== PLATFORM_OWNER) {
      const count = await this.pool.query(
        `SELECT COUNT(*)::int AS c FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = $1`,
        [PLATFORM_OWNER],
      );
      if ((count.rows[0]?.c ?? 0) <= 1) {
        throw new Error('Forbidden: debe existir al menos un usuario con rol PLATFORM_OWNER');
      }
    }

    await this.applyRoleOnUpdate(user, newRole, req.organizationId);
  }

  private async applyRoleOnUpdate(
    user: UserRow,
    newRole: { id: number; name: string },
    organizationId?: string,
  ): Promise<void> {
    const roleName = newRole.name;
    const membership = await this.invcore.getMembership(user.id);

    if (roleName === PLATFORM_OWNER) {
      if (membership) await this.invcore.deleteOrgMember(user.id);
      await this.pool.query('UPDATE users SET role_id = $2 WHERE id = $1', [user.id, newRole.id]);
      return;
    }

    if (ORG_ROLE_NAMES.has(roleName)) {
      await this.pool.query('UPDATE users SET role_id = NULL WHERE id = $1', [user.id]);
      if (membership) {
        await this.invcore.updateOrgMember(user.id, {
          organizationId: membership.orgId,
          orgRole: roleName,
        });
      } else {
        if (!organizationId?.trim()) {
          throw new Error(`Debes indicar organizationId para asignar rol ${roleName}`);
        }
        await this.invcore.createOrgMember({
          userId: user.id,
          organizationId: organizationId.trim(),
          orgRole: roleName,
        });
      }
      return;
    }

    throw new Error(`Rol no soportado: ${roleName}`);
  }

  private async toRowDto(u: UserRow): Promise<AdminUserRowDto> {
    const m = await this.invcore.getMembership(u.id);
    const platformRole = u.role_name;
    const orgRole = m?.orgRole ?? null;
    const effectiveRoleName = platformRole ?? orgRole;

    let roleId: number | null = null;
    if (effectiveRoleName) {
      const r = await this.pool.query<{ id: number }>('SELECT id FROM roles WHERE name = $1', [
        effectiveRoleName,
      ]);
      roleId = r.rows[0]?.id ?? null;
    }

    return {
      id: u.id,
      email: u.email,
      name: u.name,
      whatsappNumber: u.whatsapp_number,
      roleId,
      roleName: effectiveRoleName,
      platformRole: platformRole ?? null,
      orgRole,
      organizationId: m?.orgId ?? null,
      organizationName: m?.organizationName ?? null,
    };
  }
}
