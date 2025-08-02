import { Request, Response } from 'express';
import { query } from '@/shared/database/connection';
import {
  createSuccessResponse,
  createErrorResponse,
  createPaginatedResponse,
} from '@marketplace/shared';

// Obtener pedidos del vendedor
export const getSellerOrders = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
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

    // Parámetros de paginación y filtros
    const page = parseInt((req.query['page'] as string) || '1');
    const limit = parseInt((req.query['limit'] as string) || '20');
    const offset = (page - 1) * limit;
    const status = req.query['status'] as string;
    const payment_status = req.query['payment_status'] as string;
    const fecha_inicio = req.query['fecha_inicio'] as string;
    const fecha_fin = req.query['fecha_fin'] as string;
    const order_number = req.query['order_number'] as string;

    // Construir query base
    let baseQuery = `
      SELECT 
        o.id,
        o.customer_id,
        o.estado as status,
        o.total as total_amount,
        o.subtotal,
        o.impuestos as tax_amount,
        o.envio as shipping_amount,
        0 as discount_amount,
        'pendiente' as payment_status,
        o.metodo_pago as payment_method,
        o.direccion_entrega as delivery_address,
        '' as delivery_instructions,
        o.fecha_entrega as estimated_delivery_time,
        NULL as actual_delivery_time,
        o.notas,
        o.created_at,
        o.updated_at,
        o.nombre as customer_name,
        o.email as customer_email
      FROM orders o
      WHERE o.seller_id = $1
    `;

    const queryParams = [sellerId];
    let paramCount = 1;

    // Agregar filtros
    if (status) {
      baseQuery += ` AND o.estado = $${++paramCount}`;
      queryParams.push(status);
    }

    if (payment_status) {
      baseQuery += ` AND 'pendiente' = $${++paramCount}`;
      queryParams.push(payment_status);
    }

    // Nota: order_number no existe en la estructura actual

    if (fecha_inicio) {
      baseQuery += ` AND DATE(o.created_at) >= $${++paramCount}`;
      queryParams.push(fecha_inicio);
    }

    if (fecha_fin) {
      baseQuery += ` AND DATE(o.created_at) <= $${++paramCount}`;
      queryParams.push(fecha_fin);
    }

    // Query para obtener pedidos con paginación
    const ordersQuery =
      baseQuery +
      ` ORDER BY o.created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    queryParams.push(limit, offset);

    const ordersResult = await query(ordersQuery, queryParams);

    // Query para obtener total
    const totalQuery = `SELECT COUNT(*) as total FROM (${baseQuery}) as subquery`;
    const totalResult = await query(totalQuery, queryParams.slice(0, -2));

    const total = parseInt(totalResult.rows[0].total);

    // Obtener items para cada pedido
    const ordersWithItems = await Promise.all(
      ordersResult.rows.map(async (order: any) => {
        const itemsResult = await query(
          `
          SELECT 
            oi.id,
            oi.product_id,
            NULL as sku_id,
            oi.cantidad as quantity,
            oi.precio_unitario as unit_price,
            oi.precio_total as total_price,
            '' as notes,
            oi.nombre as product_name,
            NULL as sku_name,
            NULL as sku_code
          FROM order_items oi
          WHERE oi.order_id = $1
          ORDER BY oi.created_at ASC
          `,
          [order.id]
        );

        return {
          ...order,
          items: itemsResult.rows,
          total_items: itemsResult.rows.length,
        };
      })
    );

    res.json(createPaginatedResponse(ordersWithItems, page, limit, total));
  } catch (error) {
    console.error('Error al obtener pedidos del vendedor:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Obtener pedido específico
export const getSellerOrder = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { id } = req.params;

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

    // Obtener el pedido
    const orderResult = await query(
      `
      SELECT 
        o.id,
        o.customer_id,
        o.seller_id,
        o.estado as status,
        o.total as total_amount,
        o.subtotal,
        o.impuestos as tax_amount,
        o.envio as shipping_amount,
        0 as discount_amount,
        'pendiente' as payment_status,
        o.metodo_pago as payment_method,
        o.direccion_entrega as delivery_address,
        '' as delivery_instructions,
        o.fecha_entrega as estimated_delivery_time,
        NULL as actual_delivery_time,
        o.notas,
        o.created_at,
        o.updated_at,
        o.nombre as customer_name,
        o.email as customer_email,
        o.telefono as customer_phone
      FROM orders o
      WHERE o.id = $1 AND o.seller_id = $2
      `,
      [id, sellerId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json(createErrorResponse('Pedido no encontrado'));
    }

    const order = orderResult.rows[0];

    // Obtener items del pedido
    const itemsResult = await query(
      `
      SELECT 
        oi.id,
        oi.product_id,
        NULL as sku_id,
        oi.cantidad as quantity,
        oi.precio_unitario as unit_price,
        oi.precio_total as total_price,
        '' as notes,
        oi.created_at,
        oi.nombre as product_name,
        NULL as product_image,
        NULL as sku_name,
        NULL as sku_code
      FROM order_items oi
      WHERE oi.order_id = $1
      ORDER BY oi.created_at ASC
      `,
      [id]
    );

    // Obtener historial de estados
    const historyResult = await query(
      `
      SELECT 
        osh.id,
        osh.status,
        osh.previous_status,
        osh.notes,
        osh.created_at,
        u.nombre as created_by_name
      FROM order_status_history osh
      LEFT JOIN users u ON osh.created_by = u.id
      WHERE osh.order_id = $1
      ORDER BY osh.created_at DESC
      `,
      [id]
    );

    order.items = itemsResult.rows;
    order.history = historyResult.rows;
    order.total_items = itemsResult.rows.length;

    res.json(createSuccessResponse(order));
  } catch (error) {
    console.error('Error al obtener pedido:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Actualizar estado del pedido
export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { id } = req.params;
    const { status, notes } = req.body;

    // Validar estado
    const validStatuses = [
      'pendiente',
      'confirmado',
      'en_preparacion',
      'listo',
      'en_camino',
      'entregado',
      'cancelado',
      'rechazado',
    ];
    if (!status || !validStatuses.includes(status)) {
      return res
        .status(400)
        .json(createErrorResponse('Estado de pedido inválido'));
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

    // Verificar que el pedido existe y pertenece al vendedor
    const orderResult = await query(
      'SELECT id, status FROM orders WHERE id = $1 AND seller_id = $2',
      [id, sellerId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json(createErrorResponse('Pedido no encontrado'));
    }

    const currentStatus = orderResult.rows[0].status;

    // Validaciones específicas por estado
    if (status === 'cancelado' && currentStatus === 'entregado') {
      return res
        .status(400)
        .json(
          createErrorResponse('No se puede cancelar un pedido ya entregado')
        );
    }

    // Actualizar estado del pedido
    const updateResult = await query(
      `
      UPDATE orders 
      SET status = $1, updated_at = NOW()
      WHERE id = $2 AND seller_id = $3
      RETURNING *
      `,
      [status, id, sellerId]
    );

    if (updateResult.rows.length === 0) {
      return res.status(404).json(createErrorResponse('Pedido no encontrado'));
    }

    // Registrar cambio de estado manualmente
    await query(
      `
      INSERT INTO order_status_history (
        order_id, status, previous_status, notes, created_by
      ) VALUES ($1, $2, $3, $4, $5)
      `,
      [
        id,
        status,
        currentStatus,
        notes || 'Cambio manual de estado',
        req.user.id,
      ]
    );

    res.json(
      createSuccessResponse(
        updateResult.rows[0],
        'Estado del pedido actualizado exitosamente'
      )
    );
  } catch (error) {
    console.error('Error al actualizar estado del pedido:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Obtener notificaciones de pedidos
export const getOrderNotifications = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    // Respuesta simple sin consulta a base de datos
    res.json(
      createSuccessResponse({
        notifications: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        },
      })
    );
  } catch (error) {
    console.error('Error al obtener notificaciones de pedidos:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Marcar notificación como leída
export const markNotificationAsRead = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { id } = req.params;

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

    // Verificar que la notificación existe y pertenece a un pedido del vendedor
    const notificationResult = await query(
      `
      SELECT on.id 
      FROM order_notifications on
      JOIN orders o ON on.order_id = o.id
      WHERE on.id = $1 AND o.seller_id = $2
      `,
      [id, sellerId]
    );

    if (notificationResult.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Notificación no encontrada'));
    }

    // Marcar como leída
    await query('UPDATE order_notifications SET read = true WHERE id = $1', [
      id,
    ]);

    res.json(createSuccessResponse(null, 'Notificación marcada como leída'));
  } catch (error) {
    console.error('Error al marcar notificación como leída:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Obtener reporte de ventas
export const getSalesReport = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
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

    // Parámetros del reporte
    const fecha_inicio =
      (req.query['fecha_inicio'] as string) ||
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0];
    const fecha_fin =
      (req.query['fecha_fin'] as string) ||
      new Date().toISOString().split('T')[0];

    // Resumen general
    const summaryResult = await query(
      `
      SELECT 
        COUNT(*) as total_orders,
        COALESCE(SUM(total), 0) as total_sales,
        COALESCE(AVG(total), 0) as average_order_value,
        COUNT(CASE WHEN estado = 'entregado' THEN 1 END) as completed_orders,
        COUNT(CASE WHEN estado = 'cancelado' THEN 1 END) as cancelled_orders
      FROM orders 
      WHERE seller_id = $1 
        AND DATE(created_at) BETWEEN $2 AND $3
      `,
      [sellerId, fecha_inicio, fecha_fin]
    );

    // Ventas por estado
    const salesByStatusResult = await query(
      `
      SELECT 
        estado as status,
        COUNT(*) as count,
        COALESCE(SUM(total), 0) as total_amount
      FROM orders 
      WHERE seller_id = $1 
        AND DATE(created_at) BETWEEN $2 AND $3
      GROUP BY estado
      ORDER BY total_amount DESC
      `,
      [sellerId, fecha_inicio, fecha_fin]
    );

    // Productos más vendidos
    const topProductsResult = await query(
      `
      SELECT 
        oi.nombre as product_name,
        NULL as sku_name,
        SUM(oi.cantidad) as total_quantity,
        COALESCE(SUM(oi.precio_total), 0) as total_revenue
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE o.seller_id = $1 
        AND DATE(o.created_at) BETWEEN $2 AND $3
      GROUP BY oi.nombre
      ORDER BY total_quantity DESC
      LIMIT 10
      `,
      [sellerId, fecha_inicio, fecha_fin]
    );

    // Ventas por día
    const salesByDayResult = await query(
      `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as orders,
        COALESCE(SUM(total), 0) as sales
      FROM orders 
      WHERE seller_id = $1 
        AND DATE(created_at) BETWEEN $2 AND $3
      GROUP BY DATE(created_at)
      ORDER BY date DESC
      `,
      [sellerId, fecha_inicio, fecha_fin]
    );

    const reportData = {
      periodo: { fecha_inicio, fecha_fin },
      resumen: summaryResult.rows[0],
      ventas_por_estado: salesByStatusResult.rows,
      productos_mas_vendidos: [], // Simplificado por ahora
      ventas_por_dia: salesByDayResult.rows,
    };

    res.json(createSuccessResponse(reportData));
  } catch (error) {
    console.error('Error al generar reporte de ventas:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};
