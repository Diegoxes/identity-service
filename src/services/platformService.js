export class PlatformService {
    pool;
    invcore;
    constructor(pool, invcore) {
        this.pool = pool;
        this.invcore = invcore;
    }
    async listOrganizations() {
        return this.invcore.listOrganizations();
    }
    async listUsers() {
        const { rows } = await this.pool.query(`SELECT u.id, u.email, u.name, r.name AS role_name
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       ORDER BY u.email`);
        return Promise.all(rows.map(async (u) => {
            const m = await this.invcore.getMembership(u.id);
            return {
                id: u.id,
                email: u.email,
                name: u.name,
                orgName: m?.organizationName ?? null,
                orgRole: m?.orgRole ?? null,
                platformRole: u.role_name,
            };
        }));
    }
    async updateMaxMembers(orgId, maxMembers) {
        return this.invcore.updateMaxMembers(orgId, maxMembers);
    }
}
