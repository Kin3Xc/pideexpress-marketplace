import pool from '../shared/database/connection';
import bcrypt from 'bcryptjs';

async function seedDatabase() {
  console.log('🌱 Poblando base de datos con datos de ejemplo...');

  try {
    // Generar hash de contraseñas
    const passwordHash = await bcrypt.hash('password123', 12);

    // Insertar usuarios de ejemplo
    const users = [
      {
        email: 'admin@marketplace.com',
        password_hash: passwordHash,
        nombre: 'Administrador',
        role: 'admin',
      },
      {
        email: 'panaderia@example.com',
        password_hash: passwordHash,
        nombre: 'Juan Pérez',
        role: 'seller',
      },
      {
        email: 'cafe@example.com',
        password_hash: passwordHash,
        nombre: 'María García',
        role: 'seller',
      },
    ];

    for (const user of users) {
      await pool.query(
        `
        INSERT INTO users (email, password_hash, nombre, role)
        VALUES ($1, $2, $3, $4)
      `,
        [user.email, user.password_hash, user.nombre, user.role]
      );
    }

    // Obtener IDs de usuarios
    const adminResult = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      ['admin@marketplace.com']
    );
    const panaderiaUserResult = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      ['panaderia@example.com']
    );
    const cafeUserResult = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      ['cafe@example.com']
    );

    const panaderiaUserId = panaderiaUserResult.rows[0]?.id;
    const cafeUserId = cafeUserResult.rows[0]?.id;

    // Insertar vendedores
    const sellers = [
      {
        user_id: panaderiaUserId,
        nombre_comercial: 'Panadería La Delicia',
        descripcion:
          'Panadería artesanal con productos frescos todos los días.',
        direccion: 'Calle 123 #45-67, Ciudad',
        telefono: '3001234567',
        email: 'info@panaderialadelicia.com',
        categoria: 'Panadería',
        imagen_url:
          'https://images.unsplash.com/photo-1504674900247-0877df9cc836',
      },
      {
        user_id: cafeUserId,
        nombre_comercial: 'Café Central',
        descripcion:
          'Cafetería con el mejor café de la ciudad y repostería casera.',
        direccion: 'Carrera 10 #20-30, Ciudad',
        telefono: '3019876543',
        email: 'contacto@cafecentral.com',
        categoria: 'Cafetería',
        imagen_url:
          'https://images.unsplash.com/photo-1511920170033-f8396924c348',
      },
    ];

    for (const seller of sellers) {
      if (seller.user_id) {
        await pool.query(
          `
          INSERT INTO sellers (user_id, nombre_comercial, descripcion, direccion, telefono, email, categoria, imagen_url)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `,
          [
            seller.user_id,
            seller.nombre_comercial,
            seller.descripcion,
            seller.direccion,
            seller.telefono,
            seller.email,
            seller.categoria,
            seller.imagen_url,
          ]
        );
      }
    }

    // Obtener IDs de vendedores
    const panaderiaResult = await pool.query(
      'SELECT id FROM sellers WHERE nombre_comercial = $1',
      ['Panadería La Delicia']
    );
    const cafeResult = await pool.query(
      'SELECT id FROM sellers WHERE nombre_comercial = $1',
      ['Café Central']
    );

    const panaderiaId = panaderiaResult.rows[0]?.id;
    const cafeId = cafeResult.rows[0]?.id;

    // Insertar productos
    const products = [
      {
        seller_id: panaderiaId,
        nombre: 'Pan de chocolate',
        descripcion: 'Pan dulce relleno de chocolate artesanal.',
        precio: 3500,
        imagen_url:
          'https://images.unsplash.com/photo-1502741338009-cac2772e18bc',
        categoria: 'Panadería',
        stock: 50,
        destacado: true,
      },
      {
        seller_id: panaderiaId,
        nombre: 'Croissant',
        descripcion: 'Croissant de mantequilla recién horneado.',
        precio: 3000,
        imagen_url:
          'https://images.unsplash.com/photo-1464306076886-debca5e8a6b0',
        categoria: 'Panadería',
        stock: 40,
        destacado: true,
      },
      {
        seller_id: cafeId,
        nombre: 'Café americano',
        descripcion: 'Café negro tradicional preparado con granos selectos.',
        precio: 2500,
        imagen_url:
          'https://images.unsplash.com/photo-1519125323398-675f0ddb6308',
        categoria: 'Cafetería',
        stock: 100,
        destacado: true,
      },
      {
        seller_id: cafeId,
        nombre: 'Torta de zanahoria',
        descripcion: 'Porción de torta de zanahoria con glaseado de crema.',
        precio: 4000,
        imagen_url:
          'https://images.unsplash.com/photo-1504674900247-0877df9cc836',
        categoria: 'Cafetería',
        stock: 30,
        destacado: true,
      },
    ];

    for (const product of products) {
      if (product.seller_id) {
        await pool.query(
          `
          INSERT INTO products (seller_id, nombre, descripcion, precio, imagen_url, categoria, stock, destacado)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `,
          [
            product.seller_id,
            product.nombre,
            product.descripcion,
            product.precio,
            product.imagen_url,
            product.categoria,
            product.stock,
            product.destacado,
          ]
        );
      }
    }

    console.log('✅ Base de datos poblada exitosamente');
    console.log('📊 Datos insertados:');
    console.log('   - 3 usuarios');
    console.log('   - 2 vendedores');
    console.log('   - 4 productos');
    console.log('🎉 ¡La aplicación está lista para usar!');
  } catch (error) {
    console.error('❌ Error al poblar la base de datos:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

seedDatabase().catch(console.error);
