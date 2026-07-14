import type { InternalMembershipResponse, ModulePermissionDto, PlatformOrganizationRowDto } from '../types.js';
export interface InvcoreConfig {
    baseUrl: string;
    internalToken: string;
}
export declare class InvcoreHttpError extends Error {
    readonly status: number;
    readonly body: string;
    constructor(status: number, body: string);
}
export declare class InventoryCoreClient {
    private readonly config;
    constructor(config: InvcoreConfig);
    getMembership(userId: string): Promise<InternalMembershipResponse | null>;
    getPermissions(userId: string): Promise<ModulePermissionDto[]>;
    createOrgMember(payload: {
        userId: string;
        organizationId: string;
        orgRole: string;
    }): Promise<void>;
    updateOrgMember(userId: string, payload: {
        organizationId: string;
        orgRole: string;
    }): Promise<void>;
    deleteOrgMember(userId: string): Promise<void>;
    listOrganizations(): Promise<PlatformOrganizationRowDto[]>;
    updateMaxMembers(orgId: string, maxMembers: number): Promise<PlatformOrganizationRowDto>;
}
