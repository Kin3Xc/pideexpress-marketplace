import { Request, Response } from 'express';
import { query } from '@/shared/database/connection';
import {
  createSuccessResponse,
  createErrorResponse,
  createPaginatedResponse,
} from '@marketplace/shared';

// Obtener movimientos de inventario
export const getInventoryMovements = async (req: Request, res: Response) => {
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
    const product_id = req.query['product_id'] as string;
    const sku_id = req.query['sku_id'] as string;
    const tipo_movimiento = req.query['tipo_movimiento'] as string;
    const fecha_inicio = req.query['fecha_inicio'] as string;
    const fecha_fin = req.query['fecha_fin'] as string;

    // Construir query base
    let baseQuery = `
      SELECT 
        im.id,
        im.product_id,
        im.sku_id,
        im.tipo_movimiento,
        im.cantidad,
        im.stock_anterior,
        im.stock_nuevo,
        im.motivo,
        im.referencia,
        im.notas,
        im.created_at,
        p.nombre as producto_nombre,
        ps.nombre as sku_nombre,
        ps.sku_code as sku_code
      FROM inventory_movements im
      LEFT JOIN products p ON im.product_id = p.id
      LEFT JOIN product_skus ps ON im.sku_id = ps.id
      WHERE im.seller_id = $1
    `;

    const queryParams = [sellerId];
    let paramCount = 1;

    // Agregar filtros
    if (product_id) {
      baseQuery += ` AND im.product_id = $${++paramCount}`;
      queryParams.push(product_id);
    }

    if (sku_id) {
      baseQuery += ` AND im.sku_id = $${++paramCount}`;
      queryParams.push(sku_id);
    }

    if (tipo_movimiento) {
      baseQuery += ` AND im.tipo_movimiento = $${++paramCount}`;
      queryParams.push(tipo_movimiento);
    }

    if (fecha_inicio) {
      baseQuery += ` AND DATE(im.created_at) >= $${++paramCount}`;
      queryParams.push(fecha_inicio);
    }

    if (fecha_fin) {
      baseQuery += ` AND DATE(im.created_at) <= $${++paramCount}`;
      queryParams.push(fecha_fin);
    }

    // Query para obtener movimientos con paginación
    const movementsQuery =
      baseQuery +
      ` ORDER BY im.created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    queryParams.push(limit, offset);

    const movementsResult = await query(movementsQuery, queryParams);

    // Query para obtener total
    const totalQuery = `SELECT COUNT(*) as total FROM (${baseQuery}) as subquery`;
    const totalResult = await query(totalQuery, queryParams.slice(0, -2));

    const total = parseInt(totalResult.rows[0].total);

    res.json(createPaginatedResponse(movementsResult.rows, page, limit, total));
  } catch (error) {
    console.error('Error al obtener movimientos de inventario:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Registrar movimiento manual de inventario
export const createInventoryMovement = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const {
      product_id,
      sku_id,
      tipo_movimiento,
      cantidad,
      motivo,
      referencia,
      notas,
    } = req.body;

    // Validaciones
    if (
      !tipo_movimiento ||
      !['entrada', 'salida', 'ajuste', 'transferencia'].includes(
        tipo_movimiento
      )
    ) {
      return res
        .status(400)
        .json(createErrorResponse('Tipo de movimiento inválido'));
    }

    if (!cantidad || cantidad <= 0) {
      return res
        .status(400)
        .json(createErrorResponse('La cantidad debe ser mayor a 0'));
    }

    if (!product_id && !sku_id) {
      return res
        .status(400)
        .json(createErrorResponse('Debe especificar un producto o SKU'));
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

    // Verificar que el producto/SKU pertenece al vendedor
    let targetId: string;
    let isSku = false;

    if (sku_id) {
      const skuResult = await query(
        'SELECT ps.id, ps.stock, p.seller_id FROM product_skus ps JOIN products p ON ps.product_id = p.id WHERE ps.id = $1',
        [sku_id]
      );

      if (skuResult.rows.length === 0) {
        return res.status(404).json(createErrorResponse('SKU no encontrado'));
      }

      if (skuResult.rows[0].seller_id !== sellerId) {
        return res
          .status(403)
          .json(createErrorResponse('No tienes permisos para este SKU'));
      }

      targetId = sku_id;
      isSku = true;
    } else {
      const productResult = await query(
        'SELECT id, stock FROM products WHERE id = $1 AND seller_id = $2',
        [product_id, sellerId]
      );

      if (productResult.rows.length === 0) {
        return res
          .status(404)
          .json(createErrorResponse('Producto no encontrado'));
      }

      targetId = product_id;
    }

    // Obtener stock actual
    const currentStockResult = await query(
      isSku
        ? 'SELECT stock FROM product_skus WHERE id = $1'
        : 'SELECT stock FROM products WHERE id = $1',
      [targetId]
    );

    const currentStock = currentStockResult.rows[0].stock;
    let newStock = currentStock;

    // Calcular nuevo stock según el tipo de movimiento
    switch (tipo_movimiento) {
      case 'entrada':
        newStock = currentStock + cantidad;
        break;
      case 'salida':
        if (currentStock < cantidad) {
          return res
            .status(400)
            .json(createErrorResponse('Stock insuficiente para esta salida'));
        }
        newStock = currentStock - cantidad;
        break;
      case 'ajuste':
        newStock = cantidad;
        break;
      case 'transferencia':
        // Para transferencias, asumimos que es un ajuste directo
        newStock = cantidad;
        break;
    }

    if (newStock < 0) {
      return res
        .status(400)
        .json(createErrorResponse('El stock no puede ser negativo'));
    }

    // Actualizar stock
    await query(
      isSku
        ? 'UPDATE product_skus SET stock = $1 WHERE id = $2'
        : 'UPDATE products SET stock = $1 WHERE id = $2',
      [newStock, targetId]
    );

    // Registrar el movimiento manualmente (los triggers no se ejecutan en actualizaciones manuales)
    const movementResult = await query(
      `
      INSERT INTO inventory_movements (
        product_id, sku_id, seller_id, tipo_movimiento, cantidad,
        stock_anterior, stock_nuevo, motivo, referencia, notas, created_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
      `,
      [
        isSku ? null : targetId,
        isSku ? targetId : null,
        sellerId,
        tipo_movimiento,
        cantidad,
        currentStock,
        newStock,
        motivo || 'Movimiento manual',
        referencia || null,
        notas || null,
        req.user.id,
      ]
    );

    res
      .status(201)
      .json(
        createSuccessResponse(
          movementResult.rows[0],
          'Movimiento registrado exitosamente'
        )
      );
  } catch (error) {
    console.error('Error al crear movimiento de inventario:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Obtener alertas de inventario
export const getInventoryAlerts = async (req: Request, res: Response) => {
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
    const tipo_alerta = req.query['tipo_alerta'] as string;
    const leida = req.query['leida'] as string;

    // Construir query base
    let baseQuery = `
      SELECT 
        ia.id,
        ia.product_id,
        ia.sku_id,
        ia.tipo_alerta,
        ia.mensaje,
        ia.leida,
        ia.created_at,
        p.nombre as producto_nombre,
        ps.nombre as sku_nombre,
        ps.sku_code as sku_code
      FROM inventory_alerts ia
      LEFT JOIN products p ON ia.product_id = p.id
      LEFT JOIN product_skus ps ON ia.sku_id = ps.id
      WHERE ia.seller_id = $1
    `;

    const queryParams = [sellerId];
    let paramCount = 1;

    // Agregar filtros
    if (tipo_alerta) {
      baseQuery += ` AND ia.tipo_alerta = $${++paramCount}`;
      queryParams.push(tipo_alerta);
    }

    if (leida !== undefined) {
      baseQuery += ` AND ia.leida = $${++paramCount}`;
      queryParams.push(leida === 'true');
    }

    // Query para obtener alertas con paginación
    const alertsQuery =
      baseQuery +
      ` ORDER BY ia.created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    queryParams.push(limit, offset);

    const alertsResult = await query(alertsQuery, queryParams);

    // Query para obtener total
    const totalQuery = `SELECT COUNT(*) as total FROM (${baseQuery}) as subquery`;
    const totalResult = await query(totalQuery, queryParams.slice(0, -2));

    const total = parseInt(totalResult.rows[0].total);

    res.json(createPaginatedResponse(alertsResult.rows, page, limit, total));
  } catch (error) {
    console.error('Error al obtener alertas de inventario:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Marcar alerta como leída
export const markAlertAsRead = async (req: Request, res: Response) => {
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

    // Verificar que la alerta existe y pertenece al vendedor
    const alertResult = await query(
      'SELECT id FROM inventory_alerts WHERE id = $1 AND seller_id = $2',
      [id, sellerId]
    );

    if (alertResult.rows.length === 0) {
      return res.status(404).json(createErrorResponse('Alerta no encontrada'));
    }

    // Marcar como leída
    await query('UPDATE inventory_alerts SET leida = true WHERE id = $1', [id]);

    res.json(createSuccessResponse(null, 'Alerta marcada como leída'));
  } catch (error) {
    console.error('Error al marcar alerta como leída:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Obtener reporte de inventario
export const getInventoryReport = async (req: Request, res: Response) => {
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
    const tipo_reporte =
      (req.query['tipo_reporte'] as string) || 'stock_actual';
    const fecha_inicio = req.query['fecha_inicio'] as string;
    const fecha_fin = req.query['fecha_fin'] as string;

    let reportData: any = {};

    switch (tipo_reporte) {
      case 'stock_actual':
        // Reporte de stock actual
        const stockResult = await query(
          `
          SELECT 
            p.id,
            p.nombre,
            p.stock,
            p.stock_minimo,
            p.precio,
            c.nombre as categoria_nombre,
            COUNT(ps.id) as total_skus,
            SUM(ps.stock) as stock_skus
          FROM products p
          LEFT JOIN categories c ON p.categoria_id = c.id
          LEFT JOIN product_skus ps ON p.id = ps.product_id
          WHERE p.seller_id = $1
          GROUP BY p.id, p.nombre, p.stock, p.stock_minimo, p.precio, c.nombre
          ORDER BY p.nombre
          `,
          [sellerId]
        );

        reportData = {
          productos: stockResult.rows,
          total_productos: stockResult.rows.length,
          productos_bajos: stockResult.rows.filter(
            (p: any) => p.stock <= p.stock_minimo
          ).length,
          productos_agotados: stockResult.rows.filter((p: any) => p.stock === 0)
            .length,
        };
        break;

      case 'productos_bajos':
        // Productos con stock bajo
        const bajosResult = await query(
          `
          SELECT 
            p.id,
            p.nombre,
            p.stock,
            p.stock_minimo,
            p.precio,
            c.nombre as categoria_nombre
          FROM products p
          LEFT JOIN categories c ON p.categoria_id = c.id
          WHERE p.seller_id = $1 AND p.stock <= p.stock_minimo
          ORDER BY p.stock ASC
          `,
          [sellerId]
        );

        reportData = {
          productos: bajosResult.rows,
          total: bajosResult.rows.length,
        };
        break;

      case 'movimientos':
        // Movimientos de inventario
        if (!fecha_inicio || !fecha_fin) {
          return res
            .status(400)
            .json(createErrorResponse('Fechas de inicio y fin son requeridas'));
        }

        const movimientosResult = await query(
          `
          SELECT 
            im.tipo_movimiento,
            COUNT(*) as total_movimientos,
            SUM(im.cantidad) as cantidad_total
          FROM inventory_movements im
          WHERE im.seller_id = $1 
            AND DATE(im.created_at) BETWEEN $2 AND $3
          GROUP BY im.tipo_movimiento
          ORDER BY total_movimientos DESC
          `,
          [sellerId, fecha_inicio, fecha_fin]
        );

        reportData = {
          movimientos: movimientosResult.rows,
          periodo: { fecha_inicio, fecha_fin },
        };
        break;

      case 'valor_inventario':
        // Valor total del inventario
        const valorResult = await query(
          `
          SELECT 
            SUM(p.stock * p.precio) as valor_total_productos,
            SUM(ps.stock * ps.precio) as valor_total_skus,
            COUNT(p.id) as total_productos,
            COUNT(ps.id) as total_skus
          FROM products p
          LEFT JOIN product_skus ps ON p.id = ps.product_id
          WHERE p.seller_id = $1
          `,
          [sellerId]
        );

        reportData = {
          valor_total: valorResult.rows[0],
        };
        break;

      default:
        return res
          .status(400)
          .json(createErrorResponse('Tipo de reporte no válido'));
    }

    res.json(createSuccessResponse(reportData));
  } catch (error) {
    console.error('Error al generar reporte de inventario:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};
