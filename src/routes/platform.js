export async function registerPlatformRoutes(app, platform, guards) {
    const guard = { preHandler: [guards.authenticate, guards.requirePlatformOwner] };
    app.get('/platform/organizations', guard, async () => platform.listOrganizations());
    app.get('/platform/users', guard, async () => platform.listUsers());
    app.patch('/platform/organizations/:id/max-members', guard, async (req, reply) => {
        const { id } = req.params;
        const body = req.body;
        if (body.maxMembers == null || body.maxMembers < 1) {
            return reply.status(400).send({ error: 'maxMembers inválido' });
        }
        try {
            return await platform.updateMaxMembers(id, body.maxMembers);
        }
        catch (e) {
            return reply.status(400).send({ error: e.message });
        }
    });
}
