import fs from 'fs';
import path from 'path';
import pool from '../shared/database/connection';

async function migrateProductSkus() {
  console.log('🔄 Ejecutando migración de product_skus...');

  try {
    const migrationPath = path.join(
      __dirname,
      '../shared/database/migrations/002_product_skus.sql'
    );

    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Ejecutar la migración
    await pool.query(migrationSQL);

    console.log('✅ Migración de product_skus ejecutada correctamente');
    console.log('📊 Tabla product_skus creada');
  } catch (error) {
    console.error('❌ Error al ejecutar la migración:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

migrateProductSkus().catch(console.error);
