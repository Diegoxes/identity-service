import type { FastifyReply, FastifyRequest } from 'fastify';
import { parseSession, type SessionPrincipal } from '@smarthome/shared-jwt';

declare module 'fastify' {
  interface FastifyRequest {
    session?: SessionPrincipal;
  }
}

export function createAuthHooks(jwtSecret: string) {
  async function authenticate(request: FastifyRequest, reply: FastifyReply) {
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return reply.status(401).send({ error: 'No autenticado' });
    }
    try {
      request.session = parseSession(jwtSecret, header.slice(7));
    } catch {
      return reply.status(401).send({ error: 'Token inválido' });
    }
  }

  async function requirePlatformOwner(request: FastifyRequest, reply: FastifyReply) {
    if (!request.session || request.session.platformRole !== 'PLATFORM_OWNER') {
      return reply.status(403).send({ error: 'Forbidden' });
    }
  }

  return { authenticate, requirePlatformOwner };
}

export function createMaintenanceHook(maintenanceEnabled: () => boolean) {
  const publicPaths = new Set(['/health', '/auth/maintenance', '/auth/login', '/auth/register']);

  return async function maintenanceFilter(request: FastifyRequest, reply: FastifyReply) {
    if (!maintenanceEnabled()) return;
    if (request.method === 'OPTIONS') return;
    const path = request.url.split('?')[0]?.replace(/^\/api/, '') ?? '';
    if (publicPaths.has(path)) return;
    if (request.session?.platformRole === 'PLATFORM_OWNER') return;

    return reply.status(503).send({
      error: 'Sistema en mantenimiento. Solo el administrador (OWNER) puede acceder.',
    });
  };
}
