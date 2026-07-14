-- Identity service: tablas RBAC y usuarios (estructura equivalente a inventory-core V4)

CREATE TABLE IF NOT EXISTS roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(32) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS modules (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    key VARCHAR(64) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS role_modules (
    id BIGSERIAL PRIMARY KEY,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    module_id BIGINT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    can_create BOOLEAN NOT NULL DEFAULT false,
    can_read BOOLEAN NOT NULL DEFAULT false,
    can_update BOOLEAN NOT NULL DEFAULT false,
    can_delete BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT uk_role_module_pair UNIQUE (role_id, module_id)
);

CREATE INDEX IF NOT EXISTS idx_role_modules_role ON role_modules(role_id);
CREATE INDEX IF NOT EXISTS idx_role_modules_module ON role_modules(module_id);

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(255) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    whatsapp_number VARCHAR(64),
    role_id BIGINT REFERENCES roles(id),
    created_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);

INSERT INTO roles (id, name) VALUES (1, 'PLATFORM_OWNER') ON CONFLICT (name) DO NOTHING;
INSERT INTO roles (id, name) VALUES (2, 'MANAGER') ON CONFLICT (name) DO NOTHING;
INSERT INTO roles (id, name) VALUES (3, 'MEMBER') ON CONFLICT (name) DO NOTHING;
INSERT INTO roles (id, name) VALUES (4, 'VIEWER') ON CONFLICT (name) DO NOTHING;

SELECT setval('roles_id_seq', (SELECT COALESCE(MAX(id), 0) + 1 FROM roles), false);

INSERT INTO modules (id, name, key) VALUES (1, 'Inventario', 'INVENTORY') ON CONFLICT (key) DO NOTHING;
INSERT INTO modules (id, name, key) VALUES (2, 'Compras', 'PURCHASES') ON CONFLICT (key) DO NOTHING;
INSERT INTO modules (id, name, key) VALUES (3, 'Informes', 'REPORTS') ON CONFLICT (key) DO NOTHING;
INSERT INTO modules (id, name, key) VALUES (4, 'Usuarios', 'USERS') ON CONFLICT (key) DO NOTHING;

SELECT setval('modules_id_seq', (SELECT COALESCE(MAX(id), 0) + 1 FROM modules), false);

INSERT INTO role_modules (role_id, module_id, can_create, can_read, can_update, can_delete)
VALUES
    (1, 1, true, true, true, true),
    (1, 2, true, true, true, true),
    (1, 3, true, true, true, true),
    (1, 4, true, true, true, true)
ON CONFLICT (role_id, module_id) DO UPDATE SET
    can_create = EXCLUDED.can_create,
    can_read = EXCLUDED.can_read,
    can_update = EXCLUDED.can_update,
    can_delete = EXCLUDED.can_delete;

INSERT INTO role_modules (role_id, module_id, can_create, can_read, can_update, can_delete)
VALUES
    (2, 1, true, true, true, true),
    (2, 2, true, true, true, true),
    (2, 3, true, true, true, true),
    (2, 4, true, true, true, false)
ON CONFLICT (role_id, module_id) DO UPDATE SET
    can_create = EXCLUDED.can_create,
    can_read = EXCLUDED.can_read,
    can_update = EXCLUDED.can_update,
    can_delete = EXCLUDED.can_delete;

INSERT INTO role_modules (role_id, module_id, can_create, can_read, can_update, can_delete)
VALUES
    (3, 1, true, true, true, true),
    (3, 2, false, true, false, false),
    (3, 3, false, true, false, false),
    (3, 4, false, true, false, false)
ON CONFLICT (role_id, module_id) DO UPDATE SET
    can_create = EXCLUDED.can_create,
    can_read = EXCLUDED.can_read,
    can_update = EXCLUDED.can_update,
    can_delete = EXCLUDED.can_delete;

INSERT INTO role_modules (role_id, module_id, can_create, can_read, can_update, can_delete)
VALUES
    (4, 1, false, true, false, false),
    (4, 2, false, true, false, false),
    (4, 3, false, true, false, false),
    (4, 4, false, true, false, false)
ON CONFLICT (role_id, module_id) DO UPDATE SET
    can_create = EXCLUDED.can_create,
    can_read = EXCLUDED.can_read,
    can_update = EXCLUDED.can_update,
    can_delete = EXCLUDED.can_delete;

COMMENT ON TABLE roles IS 'Sistema RBAC identity-service — Roles: PLATFORM_OWNER, MANAGER, MEMBER, VIEWER';
