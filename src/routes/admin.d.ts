import type { FastifyInstance } from 'fastify';
import type { AdminRbacService } from '../services/adminRbacService.js';
import type { AdminUserService } from '../services/adminUserService.js';
export declare function registerAdminRoutes(app: FastifyInstance, rbac: AdminRbacService, users: AdminUserService, maintenanceEnabled: () => boolean, setMaintenance: (enabled: boolean) => void, guards: {
    authenticate: (req: unknown, reply: unknown) => Promise<void | unknown>;
    requirePlatformOwner: (req: unknown, reply: unknown) => Promise<void | unknown>;
}): Promise<void>;
