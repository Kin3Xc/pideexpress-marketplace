import fs from 'fs';
import path from 'path';
import pool from '../shared/database/connection';

async function migrateCategories() {
  console.log('🔄 Ejecutando migración de categorías...');

  try {
    const migrationPath = path.join(
      __dirname,
      '../shared/database/migrations/003_categories_seller_id.sql'
    );

    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Ejecutar la migración
    await pool.query(migrationSQL);

    console.log('✅ Migración de categorías ejecutada correctamente');
    console.log('📊 Campos seller_id y categoria_id agregados');
  } catch (error) {
    console.error('❌ Error al ejecutar la migración:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

migrateCategories().catch(console.error);
