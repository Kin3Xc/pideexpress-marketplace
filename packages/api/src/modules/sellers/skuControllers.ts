import { Request, Response } from 'express';
import { query } from '@/shared/database/connection';
import {
  createSuccessResponse,
  createErrorResponse,
} from '@marketplace/shared';

// Crear SKU para un producto
export const createProductSku = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { productId } = req.params;
    const {
      sku_code,
      nombre,
      descripcion,
      precio,
      stock,
      stock_minimo,
      atributos,
      imagen_url,
    } = req.body;

    // Validaciones
    if (!sku_code || !nombre || !precio) {
      return res
        .status(400)
        .json(
          createErrorResponse('SKU code, nombre y precio son obligatorios')
        );
    }

    if (precio <= 0) {
      return res
        .status(400)
        .json(createErrorResponse('El precio debe ser mayor a 0'));
    }

    if (stock !== undefined && stock < 0) {
      return res
        .status(400)
        .json(createErrorResponse('El stock no puede ser negativo'));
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

    // Verificar que el producto existe y pertenece al vendedor
    const productResult = await query(
      'SELECT id FROM products WHERE id = $1 AND seller_id = $2',
      [productId, sellerId]
    );

    if (productResult.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Producto no encontrado'));
    }

    // Verificar que el SKU code no esté en uso
    const existingSku = await query(
      'SELECT id FROM product_skus WHERE sku_code = $1 UNION SELECT id FROM products WHERE sku_code = $1',
      [sku_code]
    );

    if (existingSku.rows.length > 0) {
      return res
        .status(409)
        .json(createErrorResponse('El código SKU ya está en uso'));
    }

    // Crear el SKU
    const result = await query(
      `
      INSERT INTO product_skus (
        product_id, sku_code, nombre, descripcion, precio, 
        stock, stock_minimo, activo, atributos, imagen_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, true, $8, $9)
      RETURNING *
      `,
      [
        productId,
        sku_code,
        nombre.trim(),
        descripcion?.trim() || null,
        precio,
        stock || 0,
        stock_minimo || 5,
        JSON.stringify(atributos || {}),
        imagen_url || null,
      ]
    );

    res
      .status(201)
      .json(createSuccessResponse(result.rows[0], 'SKU creado exitosamente'));
  } catch (error) {
    console.error('Error al crear SKU:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Obtener SKU específico
export const getProductSku = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { productId, skuId } = req.params;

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

    // Verificar que el producto existe y pertenece al vendedor
    const productResult = await query(
      'SELECT id FROM products WHERE id = $1 AND seller_id = $2',
      [productId, sellerId]
    );

    if (productResult.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Producto no encontrado'));
    }

    // Obtener el SKU
    const result = await query(
      `
      SELECT 
        id,
        sku_code,
        nombre,
        descripcion,
        precio,
        stock,
        stock_minimo,
        activo,
        atributos,
        imagen_url,
        created_at,
        updated_at
      FROM product_skus 
      WHERE id = $1 AND product_id = $2
      `,
      [skuId, productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json(createErrorResponse('SKU no encontrado'));
    }

    res.json(createSuccessResponse(result.rows[0]));
  } catch (error) {
    console.error('Error al obtener SKU:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Actualizar SKU
export const updateProductSku = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { productId, skuId } = req.params;
    const {
      sku_code,
      nombre,
      descripcion,
      precio,
      stock,
      stock_minimo,
      activo,
      atributos,
      imagen_url,
    } = req.body;

    // Validaciones
    if (precio !== undefined && precio <= 0) {
      return res
        .status(400)
        .json(createErrorResponse('El precio debe ser mayor a 0'));
    }

    if (stock !== undefined && stock < 0) {
      return res
        .status(400)
        .json(createErrorResponse('El stock no puede ser negativo'));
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

    // Verificar que el producto existe y pertenece al vendedor
    const productResult = await query(
      'SELECT id FROM products WHERE id = $1 AND seller_id = $2',
      [productId, sellerId]
    );

    if (productResult.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Producto no encontrado'));
    }

    // Verificar que el SKU existe
    const existingSku = await query(
      'SELECT id FROM product_skus WHERE id = $1 AND product_id = $2',
      [skuId, productId]
    );

    if (existingSku.rows.length === 0) {
      return res.status(404).json(createErrorResponse('SKU no encontrado'));
    }

    // Verificar que el nuevo SKU code no esté en uso (si se está actualizando)
    if (sku_code) {
      const duplicateSku = await query(
        'SELECT id FROM product_skus WHERE sku_code = $1 AND id != $2 UNION SELECT id FROM products WHERE sku_code = $1',
        [sku_code, skuId]
      );

      if (duplicateSku.rows.length > 0) {
        return res
          .status(409)
          .json(createErrorResponse('El código SKU ya está en uso'));
      }
    }

    // Construir query de actualización dinámicamente
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (sku_code !== undefined) {
      updateFields.push(`sku_code = $${paramCount++}`);
      values.push(sku_code);
    }
    if (nombre !== undefined) {
      updateFields.push(`nombre = $${paramCount++}`);
      values.push(nombre.trim());
    }
    if (descripcion !== undefined) {
      updateFields.push(`descripcion = $${paramCount++}`);
      values.push(descripcion?.trim() || null);
    }
    if (precio !== undefined) {
      updateFields.push(`precio = $${paramCount++}`);
      values.push(precio);
    }
    if (stock !== undefined) {
      updateFields.push(`stock = $${paramCount++}`);
      values.push(stock);
    }
    if (stock_minimo !== undefined) {
      updateFields.push(`stock_minimo = $${paramCount++}`);
      values.push(stock_minimo);
    }
    if (activo !== undefined) {
      updateFields.push(`activo = $${paramCount++}`);
      values.push(activo);
    }
    if (atributos !== undefined) {
      updateFields.push(`atributos = $${paramCount++}`);
      values.push(JSON.stringify(atributos));
    }
    if (imagen_url !== undefined) {
      updateFields.push(`imagen_url = $${paramCount++}`);
      values.push(imagen_url || null);
    }

    if (updateFields.length === 0) {
      return res
        .status(400)
        .json(
          createErrorResponse('No se proporcionaron campos para actualizar')
        );
    }

    values.push(skuId, productId);
    const updateQuery = `
      UPDATE product_skus 
      SET ${updateFields.join(', ')}, updated_at = NOW()
      WHERE id = $${paramCount} AND product_id = $${paramCount + 1}
      RETURNING *
    `;

    const result = await query(updateQuery, values);

    if (result.rows.length === 0) {
      return res.status(404).json(createErrorResponse('SKU no encontrado'));
    }

    res.json(
      createSuccessResponse(result.rows[0], 'SKU actualizado exitosamente')
    );
  } catch (error) {
    console.error('Error al actualizar SKU:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Eliminar SKU
export const deleteProductSku = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { productId, skuId } = req.params;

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

    // Verificar que el producto existe y pertenece al vendedor
    const productResult = await query(
      'SELECT id FROM products WHERE id = $1 AND seller_id = $2',
      [productId, sellerId]
    );

    if (productResult.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Producto no encontrado'));
    }

    // Verificar que el SKU existe
    const existingSku = await query(
      'SELECT id FROM product_skus WHERE id = $1 AND product_id = $2',
      [skuId, productId]
    );

    if (existingSku.rows.length === 0) {
      return res.status(404).json(createErrorResponse('SKU no encontrado'));
    }

    // Verificar si hay pedidos asociados a este SKU
    const ordersResult = await query(
      'SELECT COUNT(*) as count FROM order_items WHERE sku_id = $1',
      [skuId]
    );

    if (parseInt(ordersResult.rows[0].count) > 0) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'No se puede eliminar un SKU que tiene pedidos asociados'
          )
        );
    }

    // Eliminar el SKU
    const result = await query(
      'DELETE FROM product_skus WHERE id = $1 AND product_id = $2 RETURNING id',
      [skuId, productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json(createErrorResponse('SKU no encontrado'));
    }

    res.json(createSuccessResponse(null, 'SKU eliminado exitosamente'));
  } catch (error) {
    console.error('Error al eliminar SKU:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Búsqueda avanzada de productos
export const searchProducts = async (req: Request, res: Response) => {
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

    // Parámetros de búsqueda
    const {
      search,
      product_id,
      sku_id,
      categoria_id,
      precio_min,
      precio_max,
      stock_min,
      activo,
      destacado,
      page = '1',
      limit = '20',
    } = req.query;

    const offset = (parseInt(page as string) - 1) * parseInt(limit as string);

    // Construir query de búsqueda
    let baseQuery = `
      SELECT DISTINCT
        p.id,
        p.nombre,
        p.descripcion,
        p.precio,
        p.imagen_url,
        p.categoria,
        p.stock,
        p.destacado,
        p.activo,
        p.sku_code,
        p.created_at,
        p.updated_at,
        c.nombre as categoria_nombre,
        c.id as categoria_id
      FROM products p
      LEFT JOIN categories c ON p.categoria_id = c.id
      LEFT JOIN product_skus ps ON p.id = ps.product_id
      WHERE p.seller_id = $1
    `;

    const queryParams = [sellerId];
    let paramCount = 1;

    // Agregar filtros de búsqueda
    if (search) {
      baseQuery += ` AND (
        p.nombre ILIKE $${++paramCount} OR 
        p.descripcion ILIKE $${paramCount} OR 
        p.sku_code ILIKE $${paramCount} OR
        ps.nombre ILIKE $${paramCount} OR
        ps.sku_code ILIKE $${paramCount}
      )`;
      queryParams.push(`%${search}%`);
    }

    if (product_id) {
      baseQuery += ` AND p.id = $${++paramCount}`;
      queryParams.push(product_id);
    }

    if (sku_id) {
      baseQuery += ` AND ps.id = $${++paramCount}`;
      queryParams.push(sku_id);
    }

    if (categoria_id) {
      baseQuery += ` AND p.categoria_id = $${++paramCount}`;
      queryParams.push(categoria_id);
    }

    if (precio_min) {
      baseQuery += ` AND p.precio >= $${++paramCount}`;
      queryParams.push(parseFloat(precio_min as string));
    }

    if (precio_max) {
      baseQuery += ` AND p.precio <= $${++paramCount}`;
      queryParams.push(parseFloat(precio_max as string));
    }

    if (stock_min) {
      baseQuery += ` AND p.stock >= $${++paramCount}`;
      queryParams.push(parseInt(stock_min as string));
    }

    if (activo !== undefined) {
      baseQuery += ` AND p.activo = $${++paramCount}`;
      queryParams.push(activo === 'true');
    }

    if (destacado !== undefined) {
      baseQuery += ` AND p.destacado = $${++paramCount}`;
      queryParams.push(destacado === 'true');
    }

    // Query para obtener productos con paginación
    const productsQuery =
      baseQuery +
      ` ORDER BY p.created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    queryParams.push(parseInt(limit as string), offset);

    const productsResult = await query(productsQuery, queryParams);

    // Query para obtener total
    const totalQuery = `SELECT COUNT(DISTINCT p.id) as total FROM (${baseQuery}) as subquery`;
    const totalResult = await query(totalQuery, queryParams.slice(0, -2));

    const total = parseInt(totalResult.rows[0].total);

    // Obtener SKUs para cada producto
    const productsWithSkus = await Promise.all(
      productsResult.rows.map(async (product: any) => {
        const skusResult = await query(
          `
          SELECT 
            id,
            sku_code,
            nombre,
            descripcion,
            precio,
            stock,
            stock_minimo,
            activo,
            atributos,
            imagen_url
          FROM product_skus 
          WHERE product_id = $1
          ORDER BY nombre ASC
          `,
          [product.id]
        );

        return {
          ...product,
          skus: skusResult.rows,
          total_skus: skusResult.rows.length,
        };
      })
    );

    res.json(
      createSuccessResponse({
        products: productsWithSkus,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          totalPages: Math.ceil(total / parseInt(limit as string)),
        },
      })
    );
  } catch (error) {
    console.error('Error en búsqueda de productos:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};
