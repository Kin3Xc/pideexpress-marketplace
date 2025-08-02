import fs from 'fs';
import path from 'path';
import pool from '../shared/database/connection';

async function migrateOrders() {
  console.log('🔄 Ejecutando migración del sistema de pedidos...');

  try {
    const migrationPath = path.join(
      __dirname,
      '../shared/database/migrations/005_orders_system.sql'
    );

    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Ejecutar la migración
    await pool.query(migrationSQL);

    console.log('✅ Migración del sistema de pedidos ejecutada correctamente');
    console.log('📊 Tablas de pedidos creadas:');
    console.log('   - orders');
    console.log('   - order_items');
    console.log('   - order_status_history');
    console.log('   - order_notifications');
    console.log('   - sales_reports');
    console.log('🔔 Triggers automáticos configurados:');
    console.log('   - Generación de números de pedido');
    console.log('   - Registro de cambios de estado');
    console.log('   - Actualización de totales');
    console.log('   - Verificación de stock');
    console.log('   - Actualización de inventario');
  } catch (error) {
    console.error('❌ Error al ejecutar la migración:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

migrateOrders().catch(console.error);
