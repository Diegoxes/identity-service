import type { FastifyInstance } from 'fastify';
import type { PlatformService } from '../services/platformService.js';
export declare function registerPlatformRoutes(app: FastifyInstance, platform: PlatformService, guards: {
    authenticate: (req: unknown, reply: unknown) => Promise<void | unknown>;
    requirePlatformOwner: (req: unknown, reply: unknown) => Promise<void | unknown>;
}): Promise<void>;
