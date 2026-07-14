export interface ModulePermissionDto {
    key: string;
    canCreate: boolean;
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
}
export interface AuthResponse {
    token: string;
    userId: string;
    name: string;
    email: string;
    role: string;
    platformRole: string | null;
    orgRole: string | null;
    orgId: string | null;
    orgStatus: string | null;
    needsOnboarding: boolean;
    permissions: ModulePermissionDto[];
}
export interface AuthMeResponse {
    userId: string;
    name: string;
    email: string;
    role: string;
    platformRole: string | null;
    orgRole: string | null;
    orgId: string | null;
    orgStatus: string | null;
    needsOnboarding: boolean;
    permissions: ModulePermissionDto[];
}
export interface InternalMembershipResponse {
    orgId: string;
    orgRole: string;
    orgStatus: string;
    organizationName: string;
}
export interface AdminRoleDto {
    id: number;
    name: string;
}
export interface AdminModuleDto {
    id: number;
    name: string;
    key: string;
}
export interface RoleModuleCellDto {
    roleId: number;
    moduleId: number;
    canCreate: boolean;
    canRead: boolean;
    canUpdate: boolean;
    canDelete: boolean;
}
export interface RbacMatrixResponse {
    roles: AdminRoleDto[];
    modules: AdminModuleDto[];
    permissions: RoleModuleCellDto[];
}
export interface AdminUserRowDto {
    id: string;
    email: string;
    name: string;
    whatsappNumber: string | null;
    roleId: number | null;
    roleName: string | null;
    platformRole: string | null;
    orgRole: string | null;
    organizationId: string | null;
    organizationName: string | null;
}
export interface PlatformOrganizationRowDto {
    id: string;
    name: string;
    industry: string | null;
    memberCount: number;
    maxMembers: number;
    createdAt: string | null;
}
export interface PlatformUserRowDto {
    id: string;
    email: string;
    name: string;
    orgName: string | null;
    orgRole: string | null;
    platformRole: string | null;
}
export interface UserRow {
    id: string;
    email: string;
    password: string;
    name: string;
    whatsapp_number: string | null;
    role_id: number | null;
    role_name: string | null;
}
