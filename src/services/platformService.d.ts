import type { DbPool } from '../db/pool.js';
import { InventoryCoreClient } from '../clients/invcore.js';
import type { PlatformOrganizationRowDto, PlatformUserRowDto } from '../types.js';
export declare class PlatformService {
    private readonly pool;
    private readonly invcore;
    constructor(pool: DbPool, invcore: InventoryCoreClient);
    listOrganizations(): Promise<PlatformOrganizationRowDto[]>;
    listUsers(): Promise<PlatformUserRowDto[]>;
    updateMaxMembers(orgId: string, maxMembers: number): Promise<PlatformOrganizationRowDto>;
}
