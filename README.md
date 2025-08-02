# 🏪 Marketplace Local - Monorepo

Un marketplace local completo con arquitectura modular y escalable, construido como un monorepo.

## 🎉 ¡Aplicación Iniciada Exitosamente!

La aplicación está completamente configurada y ejecutándose en los siguientes puertos:

- **🌐 API Backend**: http://localhost:3001
- **🛒 Marketplace Frontend**: http://localhost:3000
- **🛠️ Panel de Administración**: http://localhost:3002

### ✅ Estado Actual

- ✅ Base de datos PostgreSQL configurada y funcionando
- ✅ API REST con autenticación JWT operativa
- ✅ Frontend del marketplace con Next.js 15
- ✅ Panel de administración básico
- ✅ Datos de ejemplo cargados (usuarios, vendedores, productos)
- ✅ Docker configurado para PostgreSQL

### 🚀 Próximos Pasos

1. Accede a http://localhost:3000 para ver el marketplace
2. Accede a http://localhost:3002 para el panel de administración
3. La API está disponible en http://localhost:3001/api/v1

---

## 🏗️ Arquitectura

### Estructura del Monorepo

```
marketplace-monorepo/
├── packages/
│   ├── api/                    # Backend API (Node.js/Express)
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── auth/       # Autenticación y usuarios
│   │   │   │   ├── catalog/    # Gestión de catálogos
│   │   │   │   ├── orders/     # Gestión de pedidos
│   │   │   │   ├── marketplace/# Marketplace principal
│   │   │   │   └── sellers/    # Gestión de vendedores
│   │   │   ├── shared/
│   │   │   │   ├── database/   # Configuración DB
│   │   │   │   ├── middleware/ # Middlewares comunes
│   │   │   │   └── utils/      # Utilidades compartidas
│   │   │   └── app.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── marketplace/            # Frontend del marketplace
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── catalog/    # Componentes del catálogo
│   │   │   │   ├── cart/       # Carrito de compras
│   │   │   │   ├── checkout/   # Proceso de compra
│   │   │   │   └── user/       # Gestión de usuario
│   │   │   └── app/
│   │   ├── package.json
│   │   └── next.config.ts
│   └── admin/                  # Panel de administración
│       ├── src/
│       │   ├── modules/
│       │   │   ├── dashboard/  # Dashboard principal
│       │   │   ├── catalog/    # Gestión de productos
│       │   │   ├── orders/     # Gestión de pedidos
│       │   │   └── analytics/  # Analytics y reportes
│       │   └── app/
│       ├── package.json
│       └── next.config.ts
├── shared/                     # Código compartido
│   ├── types/                  # Tipos TypeScript
│   ├── constants/              # Constantes
│   └── utils/                  # Utilidades
├── docker/                     # Configuración Docker
├── package.json                # Root package.json
└── turbo.json                  # Configuración Turborepo
```

## 🚀 Tecnologías

### Backend (API)

- **Node.js** + **Express**
- **TypeScript**
- **PostgreSQL** + **pg**
- **JWT** para autenticación
- **bcryptjs** para hash de contraseñas
- **Multer** para upload de archivos
- **Nodemailer** + **Resend** para emails
- **Redis** para cache
- **Jest** para testing

### Frontend (Marketplace & Admin)

- **Next.js 15** con **App Router**
- **React 19**
- **TypeScript**
- **Tailwind CSS 4**
- **Zustand** para estado global
- **React Query** para cache de datos
- **React Hook Form** para formularios
- **Framer Motion** para animaciones
- **Axios** para HTTP client

### Herramientas de Desarrollo

- **Turborepo** para monorepo
- **ESLint** + **Prettier** para linting
- **Docker** para containerización
- **Git** para control de versiones

## 📦 Módulos

### 🔐 Auth Module

- Registro e inicio de sesión
- Gestión de roles (admin, seller, customer)
- JWT tokens
- Middleware de autenticación

### 📋 Catalog Module

- CRUD de productos
- Gestión de categorías
- Upload de imágenes
- Búsqueda y filtros

### 🛒 Orders Module

- Creación de pedidos
- Gestión de estados
- Historial de pedidos
- Notificaciones

### 🏪 Marketplace Module

- Catálogo público
- Búsqueda de productos
- Filtros por categoría
- Información de vendedores

### 👨‍💼 Sellers Module

- Perfil de vendedor
- Analytics de ventas
- Gestión de productos
- Reportes

## 🛠️ Instalación y Configuración

### Prerrequisitos

- Node.js 18+
- PostgreSQL 14+ (o Docker)
- Redis (opcional)
- Docker (opcional)

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd marketplace-monorepo
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar base de datos con Docker

```bash
# Iniciar PostgreSQL con Docker
docker-compose up -d postgres

# Esperar unos segundos para que PostgreSQL se inicialice
sleep 5
```

### 4. Configurar variables de entorno

```bash
# Copiar archivo de ejemplo de la API
cp packages/api/env.example packages/api/.env
```

### 5. Configurar base de datos

```bash
# Configurar la base de datos
npm run db:setup

# Ejecutar migraciones
npm run db:migrate

# Poblar con datos de ejemplo
npm run db:seed
```

### 6. Iniciar la aplicación

#### Opción A: Iniciar todos los servicios juntos

```bash
npm run dev
```

#### Opción B: Iniciar servicios individuales

```bash
# Terminal 1: API Backend
npm run api:dev

# Terminal 2: Marketplace Frontend
npm run marketplace:dev

# Terminal 3: Panel de Administración
npm run admin:dev
```

## 📝 Scripts Disponibles

### Root (Monorepo)

- `npm run dev` - Iniciar todos los servicios en desarrollo
- `npm run build` - Construir todos los paquetes
- `npm run lint` - Lintear todos los paquetes
- `npm run test` - Ejecutar tests
- `npm run clean` - Limpiar builds

### Base de Datos

- `npm run db:setup` - Configurar base de datos
- `npm run db:migrate` - Ejecutar migraciones
- `npm run db:seed` - Poblar con datos de prueba
- `npm run db:clean` - Limpiar datos de la base de datos

### Servicios Individuales

- `npm run api:dev` - Iniciar API en desarrollo
- `npm run marketplace:dev` - Iniciar marketplace en desarrollo
- `npm run admin:dev` - Iniciar admin en desarrollo

## 🌐 URLs de Desarrollo

- **API**: http://localhost:3001
- **Marketplace**: http://localhost:3000
- **Admin**: http://localhost:3002
- **Health Check**: http://localhost:3001/health
- **API Base URL**: http://localhost:3001/api/v1

## 📊 Base de Datos

### Tablas Principales

- `users` - Usuarios del sistema
- `sellers` - Vendedores
- `products` - Productos
- `orders` - Pedidos
- `order_items` - Items de pedidos
- `categories` - Categorías
- `reviews` - Reseñas
- `notifications` - Notificaciones

### Datos de Ejemplo

La aplicación incluye datos de ejemplo:

- **Usuarios**: admin@marketplace.com, panaderia@example.com, cafe@example.com
- **Vendedores**: Panadería La Delicia, Café Central
- **Productos**: Pan de chocolate, Croissant, Café americano, Torta de zanahoria

## 🔧 Configuración

### Variables de Entorno (API)

```env
# Base de datos
DB_HOST=localhost
DB_PORT=5432
DB_NAME=marketplace
DB_USER=postgres
DB_PASSWORD=password

# JWT
JWT_SECRET=your-secret-key

# Email
RESEND_API_KEY=your-resend-key

# Servidor
PORT=3001
NODE_ENV=development
```

### Variables de Entorno (Frontend)

```env
# API
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1

# App
NEXT_PUBLIC_APP_NAME=Marketplace Local
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## 🧪 Testing

```bash
# Ejecutar todos los tests
npm run test

# Tests específicos
npm run test:api
npm run test:marketplace
npm run test:admin
```

## 🚀 Despliegue

### Docker

```bash
# Construir imágenes
docker-compose build

# Iniciar servicios
docker-compose up -d
```

### Producción

```bash
# Construir para producción
npm run build

# Iniciar servicios
npm run start
```

## 📈 Características

### ✅ Implementadas

- [x] Estructura de monorepo
- [x] Autenticación JWT
- [x] Base de datos PostgreSQL
- [x] API REST modular
- [x] Frontend Next.js
- [x] Sistema de roles
- [x] Gestión de productos
- [x] Sistema de pedidos

### 🚧 En Desarrollo

- [ ] Panel de administración
- [ ] Sistema de pagos
- [ ] Notificaciones push
- [ ] Analytics avanzados
- [ ] Sistema de reseñas
- [ ] Wishlist
- [ ] Cupones y descuentos

### 📋 Pendientes

- [ ] Tests automatizados
- [ ] CI/CD pipeline
- [ ] Documentación API
- [ ] PWA capabilities
- [ ] Internacionalización
- [ ] Modo oscuro
- [ ] Mobile app

## 🤝 Contribución

1. Fork el proyecto
2. Crear una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 📞 Contacto

- **Email**: contacto@marketplace.local
- **Teléfono**: +57 300 123 4567
- **Sitio Web**: https://marketplace.local

---

Desarrollado con ❤️ para conectar comercios locales con sus clientes.
