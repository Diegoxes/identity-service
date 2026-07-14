import type { FastifyInstance } from 'fastify';
import type { AuthService, PasswordResetService } from '../services/authService.js';
export declare function registerAuthRoutes(app: FastifyInstance, authService: AuthService, passwordResetService: PasswordResetService, maintenanceEnabled: () => boolean, authenticate: (req: unknown, reply: unknown) => Promise<void | unknown>): Promise<void>;
