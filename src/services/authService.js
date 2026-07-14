import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { generateToken } from '@smarthome/shared-jwt';
function normalizeEmail(email) {
    return email.trim().toLowerCase();
}
async function findUserWithRole(pool, userId) {
    const { rows } = await pool.query(`SELECT u.id, u.email, u.password, u.name, u.whatsapp_number, u.role_id, r.name AS role_name
     FROM users u
     LEFT JOIN roles r ON r.id = u.role_id
     WHERE u.id = $1`, [userId]);
    return rows[0] ?? null;
}
export class AuthService {
    pool;
    invcore;
    jwtSecret;
    constructor(pool, invcore, jwtSecret) {
        this.pool = pool;
        this.invcore = invcore;
        this.jwtSecret = jwtSecret;
    }
    async register(req) {
        const email = normalizeEmail(req.email);
        const exists = await this.pool.query('SELECT 1 FROM users WHERE LOWER(email) = $1', [email]);
        if (exists.rowCount) {
            throw new Error('Email already registered');
        }
        const id = randomUUID();
        const hash = await bcrypt.hash(req.password, 10);
        await this.pool.query(`INSERT INTO users (id, email, password, name, whatsapp_number, role_id, created_at)
       VALUES ($1, $2, $3, $4, $5, NULL, NOW())`, [id, email, hash, req.name.trim(), req.whatsappNumber?.trim() ?? null]);
        const user = await findUserWithRole(this.pool, id);
        if (!user)
            throw new Error('Usuario recién creado no encontrado');
        return this.buildAuthResponse(user);
    }
    async login(req) {
        const email = normalizeEmail(req.email);
        const { rows } = await this.pool.query(`SELECT u.id, u.email, u.password, u.name, u.whatsapp_number, u.role_id, r.name AS role_name
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       WHERE LOWER(u.email) = $1`, [email]);
        const user = rows[0];
        if (!user || !(await bcrypt.compare(req.password, user.password))) {
            throw new Error('Invalid credentials');
        }
        return this.buildAuthResponse(user);
    }
    async me(userId) {
        const user = await findUserWithRole(this.pool, userId);
        if (!user)
            throw new Error('User not found');
        return this.buildAuthMeResponse(user);
    }
    async buildAuthResponse(user) {
        const me = await this.buildAuthMeResponse(user);
        const token = generateToken(this.jwtSecret, user.id, user.email, me.platformRole, me.orgId, me.orgRole);
        return { token, ...me };
    }
    async buildAuthMeResponse(user) {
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
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async requestReset(req) {
        await this.pool.query('SELECT 1 FROM users WHERE LOWER(email) = $1', [
            normalizeEmail(req.email),
        ]);
        return {
            message: 'Si el email existe, recibirás instrucciones para restablecer tu contraseña.',
        };
    }
}
