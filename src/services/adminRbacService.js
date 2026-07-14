export class AdminRbacService {
    pool;
    constructor(pool) {
        this.pool = pool;
    }
    async listRoles() {
        const { rows } = await this.pool.query('SELECT id, name FROM roles ORDER BY id');
        return rows;
    }
    async getMatrix() {
        const rolesResult = await this.pool.query('SELECT id, name FROM roles ORDER BY id');
        const modulesResult = await this.pool.query('SELECT id, name, key FROM modules ORDER BY id');
        const cellsResult = await this.pool.query(`SELECT role_id, module_id, can_create, can_read, can_update, can_delete
       FROM role_modules ORDER BY role_id, module_id`);
        const permissions = cellsResult.rows.map(r => ({
            roleId: r.role_id,
            moduleId: r.module_id,
            canCreate: r.can_create,
            canRead: r.can_read,
            canUpdate: r.can_update,
            canDelete: r.can_delete,
        }));
        return {
            roles: rolesResult.rows.map(r => ({ id: r.id, name: r.name })),
            modules: modulesResult.rows.map(m => ({ id: m.id, name: m.name, key: m.key })),
            permissions,
        };
    }
    async updatePermissionsBatch(cells) {
        for (const cell of cells) {
            const result = await this.pool.query(`UPDATE role_modules
         SET can_create = $3, can_read = $4, can_update = $5, can_delete = $6
         WHERE role_id = $1 AND module_id = $2`, [
                cell.roleId,
                cell.moduleId,
                cell.canCreate,
                cell.canRead,
                cell.canUpdate,
                cell.canDelete,
            ]);
            if (result.rowCount === 0) {
                throw new Error(`Combinación rol/módulo no encontrada: ${cell.roleId} / ${cell.moduleId}`);
            }
        }
    }
}
