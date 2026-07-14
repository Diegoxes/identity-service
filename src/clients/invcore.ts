import type { InternalMembershipResponse, ModulePermissionDto, PlatformOrganizationRowDto } from '../types.js';

export interface InvcoreConfig {
  baseUrl: string;
  internalToken: string;
}

function apiUrl(base: string, path: string): string {
  const trimmed = base.replace(/\/$/, '');
  return `${trimmed}/api${path}`;
}

async function internalFetch<T>(
  config: InvcoreConfig,
  path: string,
  init?: RequestInit,
): Promise<T> {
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
    return undefined as T;
  }
  return (await res.json()) as T;
}

export class InvcoreHttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
  ) {
    super(`invcore ${status}: ${body}`);
  }
}

export class InventoryCoreClient {
  constructor(private readonly config: InvcoreConfig) {}

  async getMembership(userId: string): Promise<InternalMembershipResponse | null> {
    try {
      return await internalFetch<InternalMembershipResponse>(
        this.config,
        `/internal/membership/${encodeURIComponent(userId)}`,
      );
    } catch {
      return null;
    }
  }

  async getPermissions(userId: string): Promise<ModulePermissionDto[]> {
    try {
      const body = await internalFetch<ModulePermissionDto[]>(
        this.config,
        `/internal/users/${encodeURIComponent(userId)}/permissions`,
      );
      return body ?? [];
    } catch (e) {
      if (e instanceof InvcoreHttpError && (e.status === 404 || e.status === 401)) {
        return [];
      }
      throw e;
    }
  }

  async createOrgMember(payload: {
    userId: string;
    organizationId: string;
    orgRole: string;
  }): Promise<void> {
    await internalFetch<void>(this.config, '/internal/org-members', {
      method: 'POST',
      body: JSON.stringify({
        userId: payload.userId,
        organizationId: payload.organizationId,
        orgRole: payload.orgRole,
      }),
    });
  }

  async updateOrgMember(
    userId: string,
    payload: { organizationId: string; orgRole: string },
  ): Promise<void> {
    await internalFetch<void>(this.config, `/internal/org-members/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async deleteOrgMember(userId: string): Promise<void> {
    try {
      await internalFetch<void>(this.config, `/internal/org-members/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
      });
    } catch (e) {
      if (e instanceof InvcoreHttpError && e.status === 404) {
        return;
      }
      throw e;
    }
  }

  async listOrganizations(): Promise<PlatformOrganizationRowDto[]> {
    try {
      const body = await internalFetch<PlatformOrganizationRowDto[]>(
        this.config,
        '/internal/organizations',
      );
      return body ?? [];
    } catch (e) {
      if (e instanceof InvcoreHttpError) {
        return [];
      }
      throw e;
    }
  }

  async updateMaxMembers(orgId: string, maxMembers: number): Promise<PlatformOrganizationRowDto> {
    return internalFetch<PlatformOrganizationRowDto>(
      this.config,
      `/internal/organizations/${encodeURIComponent(orgId)}/max-members`,
      {
        method: 'PATCH',
        body: JSON.stringify({ maxMembers }),
      },
    );
  }
}
