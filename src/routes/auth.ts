import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { AuthService, PasswordResetService } from '../services/authService.js';

type AuthHook = (req: FastifyRequest, reply: FastifyReply) => Promise<void | FastifyReply>;

export async function registerAuthRoutes(
  app: FastifyInstance,
  authService: AuthService,
  passwordResetService: PasswordResetService,
  maintenanceEnabled: () => boolean,
  authenticate: AuthHook,
) {
  app.post('/auth/register', async (req, reply) => {
    const body = req.body as {
      email?: string;
      password?: string;
      name?: string;
      whatsappNumber?: string;
    };
    if (!body.email || !body.password || !body.name) {
      return reply.status(400).send({ error: 'Datos inválidos' });
    }
    try {
      return await authService.register({
        email: body.email,
        password: body.password,
        name: body.name,
        whatsappNumber: body.whatsappNumber,
      });
    } catch (e) {
      return reply.status(400).send({ error: (e as Error).message });
    }
  });

  app.post('/auth/login', async (req, reply) => {
    const body = req.body as { email?: string; password?: string };
    if (!body.email || !body.password) {
      return reply.status(400).send({ error: 'Datos inválidos' });
    }
    try {
      return await authService.login({ email: body.email, password: body.password });
    } catch {
      return reply.status(401).send({ error: 'Invalid credentials' });
    }
  });

  app.get('/auth/me', { preHandler: authenticate }, async (req, reply) => {
    if (!req.session) return reply.status(401).send({ error: 'No autenticado' });
    try {
      return await authService.me(req.session.userId);
    } catch (e) {
      return reply.status(404).send({ error: (e as Error).message });
    }
  });

  app.get('/auth/maintenance', async () => ({ enabled: maintenanceEnabled() }));

  app.post('/auth/password-reset', async (req, reply) => {
    const body = req.body as { email?: string };
    if (!body.email) return reply.status(400).send({ error: 'Email requerido' });
    return passwordResetService.requestReset({ email: body.email });
  });
}
