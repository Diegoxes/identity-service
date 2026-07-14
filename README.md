# identity-service

Microservicio de autenticación, RBAC y administración de plataforma para SmartHome Shopper.

- **Stack:** Node.js 20+, Fastify, PostgreSQL
- **Puerto:** 8081
- **Contexto API:** `/api`

## Variables de entorno

| Variable | Descripción |
|----------|-------------|
| `PORT` | Puerto HTTP (default 8081) |
| `POSTGRES_*` o `DATABASE_URL` | PostgreSQL |
| `JWT_SECRET` | Secret compartido con inventory-core |
| `APP_INTERNAL_TOKEN` | Token para APIs internas de invcore |
| `INVENTORY_CORE_URL` | URL base de inventory-core |

## Desarrollo

```bash
npm install
npm run build
npm run dev
```

## Docker

```bash
docker build -t identity-service .
docker run -p 8081:8081 --env-file .env identity-service
```
