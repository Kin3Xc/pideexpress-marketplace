import pool from '../shared/database/connection';

async function cleanDatabase() {
  console.log('🧹 Limpiando base de datos...');

  try {
    // Eliminar datos en orden para respetar las foreign keys
    await pool.query('DELETE FROM order_items');
    await pool.query('DELETE FROM orders');
    await pool.query('DELETE FROM reviews');
    await pool.query('DELETE FROM notifications');
    await pool.query('DELETE FROM products');
    await pool.query('DELETE FROM sellers');
    await pool.query('DELETE FROM categories');
    await pool.query('DELETE FROM users');
    await pool.query('DELETE FROM app_config');

    console.log('✅ Base de datos limpiada exitosamente');
  } catch (error) {
    console.error('❌ Error al limpiar la base de datos:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

cleanDatabase().catch(console.error);
