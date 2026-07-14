import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PlatformService } from '../services/platformService.js';

type Guard = (req: FastifyRequest, reply: FastifyReply) => Promise<void | FastifyReply>;

export async function registerPlatformRoutes(
  app: FastifyInstance,
  platform: PlatformService,
  guards: {
    authenticate: Guard;
    requirePlatformOwner: Guard;
  },
) {
  const guard = { preHandler: [guards.authenticate, guards.requirePlatformOwner] };

  app.get('/platform/organizations', guard, async () => platform.listOrganizations());
  app.get('/platform/users', guard, async () => platform.listUsers());

  app.patch('/platform/organizations/:id/max-members', guard, async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = req.body as { maxMembers?: number };
    if (body.maxMembers == null || body.maxMembers < 1) {
      return reply.status(400).send({ error: 'maxMembers inválido' });
    }
    try {
      return await platform.updateMaxMembers(id, body.maxMembers);
    } catch (e) {
      return reply.status(400).send({ error: (e as Error).message });
    }
  });
}
