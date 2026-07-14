function apiUrl(base, path) {
    const trimmed = base.replace(/\/$/, '');
    return `${trimmed}/api${path}`;
}
async function internalFetch(config, path, init) {
    const headers = new Headers(init?.headers);
    headers.set('X-Internal-Token', config.internalToken);
    if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(apiUrl(config.baseUrl, path), { ...init, headers });
    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new InvcoreHttpError(res.status, text || res.statusText);
    }
    if (res.status === 204) {
        return undefined;
    }
    return (await res.json());
}
export class InvcoreHttpError extends Error {
    status;
    body;
    constructor(status, body) {
        super(`invcore ${status}: ${body}`);
        this.status = status;
        this.body = body;
    }
}
export class InventoryCoreClient {
    config;
    constructor(config) {
        this.config = config;
    }
    async getMembership(userId) {
        try {
            return await internalFetch(this.config, `/internal/membership/${encodeURIComponent(userId)}`);
        }
        catch (e) {
            if (e instanceof InvcoreHttpError && e.status === 404) {
                return null;
            }
            throw e;
        }
    }
    async getPermissions(userId) {
        try {
            const body = await internalFetch(this.config, `/internal/users/${encodeURIComponent(userId)}/permissions`);
            return body ?? [];
        }
        catch (e) {
            if (e instanceof InvcoreHttpError && (e.status === 404 || e.status === 401)) {
                return [];
            }
            throw e;
        }
    }
    async createOrgMember(payload) {
        await internalFetch(this.config, '/internal/org-members', {
            method: 'POST',
            body: JSON.stringify({
                userId: payload.userId,
                organizationId: payload.organizationId,
                orgRole: payload.orgRole,
            }),
        });
    }
    async updateOrgMember(userId, payload) {
        await internalFetch(this.config, `/internal/org-members/${encodeURIComponent(userId)}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    }
    async deleteOrgMember(userId) {
        try {
            await internalFetch(this.config, `/internal/org-members/${encodeURIComponent(userId)}`, {
                method: 'DELETE',
            });
        }
        catch (e) {
            if (e instanceof InvcoreHttpError && e.status === 404) {
                return;
            }
            throw e;
        }
    }
    async listOrganizations() {
        try {
            const body = await internalFetch(this.config, '/internal/organizations');
            return body ?? [];
        }
        catch (e) {
            if (e instanceof InvcoreHttpError) {
                return [];
            }
            throw e;
        }
    }
    async updateMaxMembers(orgId, maxMembers) {
        return internalFetch(this.config, `/internal/organizations/${encodeURIComponent(orgId)}/max-members`, {
            method: 'PATCH',
            body: JSON.stringify({ maxMembers }),
        });
    }
}
