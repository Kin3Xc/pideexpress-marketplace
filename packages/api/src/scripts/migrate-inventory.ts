import fs from 'fs';
import path from 'path';
import pool from '../shared/database/connection';

async function migrateInventory() {
  console.log('🔄 Ejecutando migración de inventario...');

  try {
    const migrationPath = path.join(
      __dirname,
      '../shared/database/migrations/004_inventory_movements.sql'
    );

    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Ejecutar la migración
    await pool.query(migrationSQL);

    console.log('✅ Migración de inventario ejecutada correctamente');
    console.log('📊 Tablas de inventario creadas:');
    console.log('   - inventory_movements');
    console.log('   - inventory_alerts');
    console.log('   - inventory_reports');
    console.log('🔔 Triggers automáticos configurados');
  } catch (error) {
    console.error('❌ Error al ejecutar la migración:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

migrateInventory().catch(console.error);
