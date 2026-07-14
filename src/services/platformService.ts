import type { DbPool } from '../db/pool.js';
import { InventoryCoreClient } from '../clients/invcore.js';
import type { PlatformOrganizationRowDto, PlatformUserRowDto } from '../types.js';

export class PlatformService {
  constructor(
    private readonly pool: DbPool,
    private readonly invcore: InventoryCoreClient,
  ) {}

  async listOrganizations(): Promise<PlatformOrganizationRowDto[]> {
    return this.invcore.listOrganizations();
  }

  async listUsers(): Promise<PlatformUserRowDto[]> {
    const { rows } = await this.pool.query<{
      id: string;
      email: string;
      name: string;
      role_name: string | null;
    }>(
      `SELECT u.id, u.email, u.name, r.name AS role_name
       FROM users u
       LEFT JOIN roles r ON r.id = u.role_id
       ORDER BY u.email`,
    );

    return Promise.all(
      rows.map(async u => {
        const m = await this.invcore.getMembership(u.id);
        return {
          id: u.id,
          email: u.email,
          name: u.name,
          orgName: m?.organizationName ?? null,
          orgRole: m?.orgRole ?? null,
          platformRole: u.role_name,
        };
      }),
    );
  }

  async updateMaxMembers(orgId: string, maxMembers: number): Promise<PlatformOrganizationRowDto> {
    return this.invcore.updateMaxMembers(orgId, maxMembers);
  }
}
