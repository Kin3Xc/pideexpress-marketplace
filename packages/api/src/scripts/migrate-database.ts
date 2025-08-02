import fs from 'fs';
import path from 'path';
import pool from '../shared/database/connection';

async function migrateDatabase() {
  console.log('🔄 Ejecutando migraciones de la base de datos...');

  try {
    // Lista de migraciones en orden
    const migrations = ['001_initial_schema.sql', '002_product_skus.sql'];

    for (const migrationFile of migrations) {
      console.log(`📝 Ejecutando migración: ${migrationFile}`);

      const migrationPath = path.join(
        __dirname,
        '../shared/database/migrations',
        migrationFile
      );

      // Verificar si el archivo existe
      if (!fs.existsSync(migrationPath)) {
        console.log(`⚠️  Archivo de migración no encontrado: ${migrationFile}`);
        continue;
      }

      const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

      // Ejecutar la migración
      await pool.query(migrationSQL);

      console.log(`✅ Migración ${migrationFile} ejecutada correctamente`);
    }

    console.log('🎉 Todas las migraciones ejecutadas correctamente');
    console.log('📊 Esquema de base de datos actualizado');
  } catch (error) {
    console.error('❌ Error al ejecutar la migración:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

migrateDatabase().catch(console.error);
