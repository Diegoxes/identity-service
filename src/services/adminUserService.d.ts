import type { DbPool } from '../db/pool.js';
import { InventoryCoreClient } from '../clients/invcore.js';
import type { AdminUserRowDto } from '../types.js';
export declare class AdminUserService {
    private readonly pool;
    private readonly invcore;
    constructor(pool: DbPool, invcore: InventoryCoreClient);
    listUsers(): Promise<AdminUserRowDto[]>;
    createUser(req: {
        email: string;
        password: string;
        name: string;
        roleId: number;
        whatsappNumber?: string;
        organizationId?: string;
    }): Promise<AdminUserRowDto>;
    updateUserRole(userId: string, req: {
        roleId: number;
        organizationId?: string;
    }): Promise<void>;
    private applyRoleOnUpdate;
    private toRowDto;
}
