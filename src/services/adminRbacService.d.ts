import type { DbPool } from '../db/pool.js';
import type { AdminRoleDto, RbacMatrixResponse, RoleModuleCellDto } from '../types.js';
export declare class AdminRbacService {
    private readonly pool;
    constructor(pool: DbPool);
    listRoles(): Promise<AdminRoleDto[]>;
    getMatrix(): Promise<RbacMatrixResponse>;
    updatePermissionsBatch(cells: RoleModuleCellDto[]): Promise<void>;
}
