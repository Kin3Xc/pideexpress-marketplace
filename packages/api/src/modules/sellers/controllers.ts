import { Request, Response } from 'express';
import { query } from '@/shared/database/connection';
import {
  createSuccessResponse,
  createErrorResponse,
  isValidEmail,
  isValidPhone,
} from '@marketplace/shared';

// Obtener perfil completo del vendedor
export const getSellerProfile = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    // Verificar que el usuario sea un vendedor
    if (req.user.role !== 'seller') {
      return res
        .status(403)
        .json(
          createErrorResponse(
            'Acceso denegado. Solo vendedores pueden acceder a este recurso'
          )
        );
    }

    const result = await query(
      `
      SELECT 
        s.id,
        s.nombre_comercial,
        s.descripcion,
        s.direccion,
        s.telefono,
        s.email,
        s.categoria,
        s.imagen_url,
        s.horario,
        s.activo,
        s.verificado,
        s.rating,
        s.total_ventas,
        s.created_at,
        s.updated_at,
        u.nombre as nombre_usuario,
        u.email as email_usuario
      FROM sellers s
      JOIN users u ON s.user_id = u.id
      WHERE s.user_id = $1
    `,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Perfil de vendedor no encontrado'));
    }

    const seller = result.rows[0];

    // Obtener estadísticas básicas
    const statsResult = await query(
      `
      SELECT 
        COUNT(*) as total_productos,
        COUNT(CASE WHEN activo = true THEN 1 END) as productos_activos,
        COUNT(CASE WHEN destacado = true THEN 1 END) as productos_destacados
      FROM products 
      WHERE seller_id = $1
    `,
      [seller.id]
    );

    const stats = statsResult.rows[0];

    res.json(
      createSuccessResponse({
        ...seller,
        estadisticas: stats,
      })
    );
  } catch (error) {
    console.error('Error al obtener perfil del vendedor:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Actualizar perfil del vendedor
export const updateSellerProfile = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    if (req.user.role !== 'seller') {
      return res
        .status(403)
        .json(
          createErrorResponse(
            'Acceso denegado. Solo vendedores pueden acceder a este recurso'
          )
        );
    }

    const {
      nombre_comercial,
      descripcion,
      direccion,
      telefono,
      email,
      categoria,
      imagen_url,
      horario,
    } = req.body;

    // Validaciones
    if (nombre_comercial && nombre_comercial.length < 2) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'El nombre comercial debe tener al menos 2 caracteres'
          )
        );
    }

    if (email && !isValidEmail(email)) {
      return res.status(400).json(createErrorResponse('Email inválido'));
    }

    if (telefono && !isValidPhone(telefono)) {
      return res.status(400).json(createErrorResponse('Teléfono inválido'));
    }

    // Verificar si el email ya existe (si se está actualizando)
    if (email) {
      const existingEmail = await query(
        'SELECT id FROM sellers WHERE email = $1 AND user_id != $2',
        [email, req.user.id]
      );
      if (existingEmail.rows.length > 0) {
        return res
          .status(409)
          .json(
            createErrorResponse('El email ya está en uso por otro vendedor')
          );
      }
    }

    // Construir query de actualización dinámicamente
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (nombre_comercial !== undefined) {
      updateFields.push(`nombre_comercial = $${paramCount++}`);
      values.push(nombre_comercial);
    }
    if (descripcion !== undefined) {
      updateFields.push(`descripcion = $${paramCount++}`);
      values.push(descripcion);
    }
    if (direccion !== undefined) {
      updateFields.push(`direccion = $${paramCount++}`);
      values.push(direccion);
    }
    if (telefono !== undefined) {
      updateFields.push(`telefono = $${paramCount++}`);
      values.push(telefono);
    }
    if (email !== undefined) {
      updateFields.push(`email = $${paramCount++}`);
      values.push(email);
    }
    if (categoria !== undefined) {
      updateFields.push(`categoria = $${paramCount++}`);
      values.push(categoria);
    }
    if (imagen_url !== undefined) {
      updateFields.push(`imagen_url = $${paramCount++}`);
      values.push(imagen_url);
    }
    if (horario !== undefined) {
      updateFields.push(`horario = $${paramCount++}`);
      values.push(JSON.stringify(horario));
    }

    if (updateFields.length === 0) {
      return res
        .status(400)
        .json(
          createErrorResponse('No se proporcionaron campos para actualizar')
        );
    }

    values.push(req.user.id);
    const updateQuery = `
      UPDATE sellers 
      SET ${updateFields.join(', ')}, updated_at = NOW()
      WHERE user_id = $${paramCount}
      RETURNING *
    `;

    const result = await query(updateQuery, values);

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Perfil de vendedor no encontrado'));
    }

    res.json(
      createSuccessResponse(result.rows[0], 'Perfil actualizado exitosamente')
    );
  } catch (error) {
    console.error('Error al actualizar perfil del vendedor:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Obtener analytics del vendedor
export const getSellerAnalytics = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    if (req.user.role !== 'seller') {
      return res
        .status(403)
        .json(
          createErrorResponse(
            'Acceso denegado. Solo vendedores pueden acceder a este recurso'
          )
        );
    }

    // Obtener ID del vendedor
    const sellerResult = await query(
      'SELECT id FROM sellers WHERE user_id = $1',
      [req.user.id]
    );

    if (sellerResult.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Vendedor no encontrado'));
    }

    const sellerId = sellerResult.rows[0].id;

    // Estadísticas de productos
    const productsStats = await query(
      `
      SELECT 
        COUNT(*) as total_productos,
        COUNT(CASE WHEN activo = true THEN 1 END) as productos_activos,
        COUNT(CASE WHEN destacado = true THEN 1 END) as productos_destacados,
        AVG(precio) as precio_promedio,
        SUM(stock) as stock_total
      FROM products 
      WHERE seller_id = $1
    `,
      [sellerId]
    );

    // Estadísticas de pedidos (últimos 30 días)
    const ordersStats = await query(
      `
      SELECT 
        COUNT(*) as total_pedidos,
        COUNT(CASE WHEN estado = 'entregado' THEN 1 END) as pedidos_entregados,
        COUNT(CASE WHEN estado = 'pendiente' THEN 1 END) as pedidos_pendientes,
        SUM(total) as ingresos_totales,
        AVG(total) as ticket_promedio
      FROM orders 
      WHERE seller_id = $1 
      AND created_at >= NOW() - INTERVAL '30 days'
    `,
      [sellerId]
    );

    // Productos más vendidos
    const topProducts = await query(
      `
      SELECT 
        p.nombre,
        p.precio,
        COUNT(oi.id) as veces_vendido,
        SUM(oi.cantidad) as cantidad_total_vendida
      FROM products p
      LEFT JOIN order_items oi ON p.id = oi.product_id
      LEFT JOIN orders o ON oi.order_id = o.id
      WHERE p.seller_id = $1 
      AND o.estado = 'entregado'
      GROUP BY p.id, p.nombre, p.precio
      ORDER BY cantidad_total_vendida DESC
      LIMIT 5
    `,
      [sellerId]
    );

    const analytics = {
      productos: productsStats.rows[0],
      pedidos: ordersStats.rows[0],
      top_productos: topProducts.rows,
    };

    res.json(createSuccessResponse(analytics));
  } catch (error) {
    console.error('Error al obtener analytics del vendedor:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};
