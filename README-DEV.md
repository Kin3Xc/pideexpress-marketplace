# 🚀 Guía de Desarrollo Local

Este proyecto es un catálogo de comercios construido con Next.js, TypeScript y PostgreSQL.

## 📋 Prerrequisitos

- Node.js 18 o superior
- Docker Desktop
- npm o yarn

## 🛠️ Configuración Inicial

### 1. Clonar el repositorio
```bash
git clone <url-del-repositorio>
cd web-catalogo-comercios
```

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
Crea un archivo `.env.local` en la raíz del proyecto:
```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1hcmtldHBsYWNlIiwicm9sZSI6ImFub24iLCJpYXQiOjE2NzM5MjAwMDAsImV4cCI6MTk4OTQ5NjAwMH0.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8

# Database Configuration
DATABASE_URL=postgresql://postgres:password@localhost:5432/marketplace
```

## 🐳 Desarrollo con Docker

### Opción 1: Script automatizado (Recomendado)
```bash
./scripts/dev.sh
```

### Opción 2: Manual
1. Levantar la base de datos:
```bash
docker-compose up -d
```

2. Instalar dependencias del frontend:
```bash
cd packages/marketplace
npm install
```

3. Iniciar el servidor de desarrollo:
```bash
npm run dev
```

## 🌐 Acceso a la aplicación

- **Frontend**: http://localhost:3000
- **Base de datos PostgreSQL**: localhost:5432
- **Supabase local**: localhost:8000

## 📊 Estructura de la Base de Datos

El proyecto incluye las siguientes tablas:
- `comercios`: Información de los comercios
- `productos`: Productos de cada comercio
- `pedidos`: Pedidos realizados por los usuarios
- `pedido_items`: Items individuales de cada pedido

## 🔧 Comandos Útiles

```bash
# Detener contenedores
docker-compose down

# Ver logs de PostgreSQL
docker logs marketplace-postgres

# Conectar a PostgreSQL
docker exec -it marketplace-postgres psql -U postgres -d marketplace

# Reinstalar dependencias
cd packages/marketplace && rm -rf node_modules package-lock.json && npm install
```

## 🐛 Solución de Problemas

### Error: "Module not found: Can't resolve '@supabase/ssr'"
```bash
cd packages/marketplace
npm install @supabase/ssr @supabase/supabase-js
```

### Error: "Connection refused" en PostgreSQL
```bash
# Verificar que el contenedor esté corriendo
docker ps

# Reiniciar el contenedor
docker-compose restart postgres
```

### Error: "Port already in use"
```bash
# Verificar qué está usando el puerto
lsof -i :3000
lsof -i :5432

# Detener el proceso o cambiar el puerto en docker-compose.yml
```

## 📝 Notas de Desarrollo

- El proyecto usa Turbo para el monorepo
- La base de datos se inicializa automáticamente con datos de ejemplo
- Las imágenes de productos usan Unsplash como placeholder
- El frontend está en `packages/marketplace/`
- La configuración de Supabase está en `src/lib/` 