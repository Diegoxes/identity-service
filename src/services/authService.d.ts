import type { DbPool } from '../db/pool.js';
import { InventoryCoreClient } from '../clients/invcore.js';
import type { AuthMeResponse, AuthResponse } from '../types.js';
export declare class AuthService {
    private readonly pool;
    private readonly invcore;
    private readonly jwtSecret;
    constructor(pool: DbPool, invcore: InventoryCoreClient, jwtSecret: string);
    register(req: {
        email: string;
        password: string;
        name: string;
        whatsappNumber?: string;
    }): Promise<AuthResponse>;
    login(req: {
        email: string;
        password: string;
    }): Promise<AuthResponse>;
    me(userId: string): Promise<AuthMeResponse>;
    private buildAuthResponse;
    private buildAuthMeResponse;
}
export declare class PasswordResetService {
    private readonly pool;
    constructor(pool: DbPool);
    requestReset(req: {
        email: string;
    }): Promise<{
        message: string;
    }>;
}
