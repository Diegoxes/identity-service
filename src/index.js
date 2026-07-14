import Fastify from 'fastify';
import cors from '@fastify/cors';
import { createPool, runMigrations } from './db/pool.js';
import { InventoryCoreClient } from './clients/invcore.js';
import { AuthService, PasswordResetService } from './services/authService.js';
import { AdminRbacService } from './services/adminRbacService.js';
import { AdminUserService } from './services/adminUserService.js';
import { PlatformService } from './services/platformService.js';
import { createAuthHooks, createMaintenanceHook } from './middleware/auth.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerAdminRoutes } from './routes/admin.js';
import { registerPlatformRoutes } from './routes/platform.js';
function env(name, fallback) {
    const v = process.env[name] ?? fallback;
    if (v == null || v === '')
        throw new Error(`Falta variable de entorno: ${name}`);
    return v;
}
function databaseUrl() {
    if (process.env.DATABASE_URL)
        return process.env.DATABASE_URL;
    const host = process.env.POSTGRES_HOST ?? 'localhost';
    const port = process.env.POSTGRES_PORT ?? '5432';
    const db = process.env.POSTGRES_DB ?? 'smarthome_identity';
    const user = process.env.SPRING_DATASOURCE_USERNAME ?? process.env.POSTGRES_USER ?? 'postgres';
    const pass = process.env.SPRING_DATASOURCE_PASSWORD ?? process.env.POSTGRES_PASSWORD ?? 'postgres';
    return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}:${port}/${db}`;
}
async function main() {
    const port = Number(process.env.PORT ?? 8081);
    const jwtSecret = env('JWT_SECRET', 'smarthome-shopper-dev-only-32chars-min!');
    const invcoreUrl = env('INVENTORY_CORE_URL', 'http://localhost:8084');
    const internalToken = env('APP_INTERNAL_TOKEN', 'local-internal-token');
    let maintenanceEnabled = process.env.APP_MAINTENANCE_ENABLED === 'true';
    const pool = createPool(databaseUrl());
    await runMigrations(pool);
    const invcore = new InventoryCoreClient({ baseUrl: invcoreUrl, internalToken });
    const authService = new AuthService(pool, invcore, jwtSecret);
    const passwordResetService = new PasswordResetService(pool);
    const adminRbac = new AdminRbacService(pool);
    const adminUsers = new AdminUserService(pool, invcore);
    const platform = new PlatformService(pool, invcore);
    const { authenticate, requirePlatformOwner } = createAuthHooks(jwtSecret);
    const maintenanceHook = createMaintenanceHook(() => maintenanceEnabled);
    const app = Fastify({ logger: true });
    await app.register(cors, {
        origin: true,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    });
    app.addHook('onRequest', async (req, reply) => {
        const header = req.headers.authorization;
        if (header?.startsWith('Bearer ')) {
            try {
                const { parseSession } = await import('@smarthome/shared-jwt');
                req.session = parseSession(jwtSecret, header.slice(7));
            }
            catch {
                /* público o token inválido — rutas protegidas lo validan */
            }
        }
        await maintenanceHook(req, reply);
    });
    await app.register(async (api) => {
        api.get('/health', async () => ({ status: 'up' }));
        await registerAuthRoutes(api, authService, passwordResetService, () => maintenanceEnabled, authenticate);
        await registerAdminRoutes(api, adminRbac, adminUsers, () => maintenanceEnabled, v => {
            maintenanceEnabled = v;
        }, { authenticate, requirePlatformOwner });
        await registerPlatformRoutes(api, platform, { authenticate, requirePlatformOwner });
    }, { prefix: '/api' });
    await app.listen({ port, host: '0.0.0.0' });
    app.log.info(`identity-service Node escuchando en :${port}`);
}
main().catch(err => {
    console.error(err);
    process.exit(1);
});
