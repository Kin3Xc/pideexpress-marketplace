#!/bin/bash

echo "🚀 Iniciando el entorno de desarrollo..."

# Verificar si Docker está corriendo
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker no está corriendo. Por favor inicia Docker Desktop."
    exit 1
fi

# Detener contenedores existentes
echo "🛑 Deteniendo contenedores existentes..."
docker-compose down

# Construir y levantar contenedores
echo "🔨 Construyendo y levantando contenedores..."
docker-compose up -d

# Esperar a que PostgreSQL esté listo
echo "⏳ Esperando a que PostgreSQL esté listo..."
sleep 10

# Verificar que PostgreSQL esté funcionando
echo "🔍 Verificando conexión a PostgreSQL..."
docker exec marketplace-postgres pg_isready -U postgres

if [ $? -eq 0 ]; then
    echo "✅ PostgreSQL está funcionando correctamente"
else
    echo "❌ Error conectando a PostgreSQL"
    exit 1
fi

# Instalar dependencias del frontend
echo "📦 Instalando dependencias del frontend..."
cd packages/marketplace
npm install

# Iniciar el frontend en modo desarrollo
echo "🌐 Iniciando el frontend en modo desarrollo..."
npm run dev 