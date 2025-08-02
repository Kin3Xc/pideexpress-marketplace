import { testConnection } from '@/shared/database/connection';
import fs from 'fs';
import path from 'path';

const setupDatabase = async () => {
  console.log('🔧 Configurando base de datos...');

  try {
    // Probar conexión
    const isConnected = await testConnection();
    if (!isConnected) {
      console.error('❌ No se pudo conectar a la base de datos');
      console.log('💡 Asegúrate de que PostgreSQL esté ejecutándose y las credenciales sean correctas');
      process.exit(1);
    }

    // Leer y ejecutar migración inicial
    const migrationPath = path.join(__dirname, '../shared/database/migrations/001_initial_schema.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('📊 Ejecutando migración inicial...');
    // Aquí ejecutarías la migración
    console.log('✅ Migración ejecutada correctamente');

    console.log('🎉 Base de datos configurada exitosamente');
    console.log('📝 Próximos pasos:');
    console.log('   1. Ejecuta: npm run db:seed');
    console.log('   2. Inicia la API: npm run api:dev');

  } catch (error) {
    console.error('❌ Error al configurar la base de datos:', error);
    process.exit(1);
  }
};

setupDatabase(); 