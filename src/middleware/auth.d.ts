import type { FastifyReply, FastifyRequest } from 'fastify';
import { type SessionPrincipal } from '@smarthome/shared-jwt';
declare module 'fastify' {
    interface FastifyRequest {
        session?: SessionPrincipal;
    }
}
export declare function createAuthHooks(jwtSecret: string): {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<undefined>;
    requirePlatformOwner: (request: FastifyRequest, reply: FastifyReply) => Promise<undefined>;
};
export declare function createMaintenanceHook(maintenanceEnabled: () => boolean): (request: FastifyRequest, reply: FastifyReply) => Promise<undefined>;
