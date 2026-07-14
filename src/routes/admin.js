export async function registerAdminRoutes(app, rbac, users, maintenanceEnabled, setMaintenance, guards) {
    const admin = { preHandler: [guards.authenticate, guards.requirePlatformOwner] };
    app.get('/admin/rbac', admin, async () => rbac.getMatrix());
    app.get('/admin/roles', admin, async () => rbac.listRoles());
    app.put('/admin/rbac/permissions', admin, async (req, reply) => {
        const body = req.body;
        if (!body.cells?.length)
            return reply.status(400).send({ error: 'cells requerido' });
        try {
            await rbac.updatePermissionsBatch(body.cells.map(c => ({
                roleId: Number(c.roleId),
                moduleId: Number(c.moduleId),
                canCreate: Boolean(c.canCreate),
                canRead: Boolean(c.canRead),
                canUpdate: Boolean(c.canUpdate),
                canDelete: Boolean(c.canDelete),
            })));
            return reply.status(200).send();
        }
        catch (e) {
            return reply.status(400).send({ error: e.message });
        }
    });
    app.get('/admin/users', admin, async () => users.listUsers());
    app.post('/admin/users', admin, async (req, reply) => {
        const body = req.body;
        try {
            return await users.createUser({
                email: String(body.email ?? ''),
                password: String(body.password ?? ''),
                name: String(body.name ?? ''),
                roleId: Number(body.roleId),
                whatsappNumber: body.whatsappNumber ? String(body.whatsappNumber) : undefined,
                organizationId: body.organizationId ? String(body.organizationId) : undefined,
            });
        }
        catch (e) {
            return reply.status(400).send({ error: e.message });
        }
    });
    app.patch('/admin/users/:id/role', admin, async (req, reply) => {
        const { id } = req.params;
        const body = req.body;
        if (body.roleId == null)
            return reply.status(400).send({ error: 'roleId requerido' });
        try {
            await users.updateUserRole(id, {
                roleId: Number(body.roleId),
                organizationId: body.organizationId,
            });
            return reply.status(200).send();
        }
        catch (e) {
            const msg = e.message;
            const status = msg.startsWith('Forbidden') ? 403 : 400;
            return reply.status(status).send({ error: msg });
        }
    });
    app.get('/admin/maintenance', admin, async () => ({ enabled: maintenanceEnabled() }));
    app.put('/admin/maintenance', admin, async (req, reply) => {
        const body = req.body;
        if (typeof body.enabled !== 'boolean') {
            return reply.status(400).send({ error: 'enabled requerido' });
        }
        setMaintenance(body.enabled);
        return reply.status(200).send();
    });
}
