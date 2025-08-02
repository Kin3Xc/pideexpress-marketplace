import { Request, Response } from 'express';
import { query } from '@/shared/database/connection';
import {
  createSuccessResponse,
  createErrorResponse,
  createPaginatedResponse,
} from '@marketplace/shared';

// Listar productos del vendedor
export const getSellerProducts = async (req: Request, res: Response) => {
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
    const search = req.query['search'] as string;
    const categoria_id = req.query['categoria_id'] as string;
    const activo = req.query['activo'] as string;

    // Construir query base
    let baseQuery = `
      SELECT 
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
      WHERE p.seller_id = $1
    `;

    const queryParams = [sellerId];
    let paramCount = 1;

    // Agregar filtros
    if (search) {
      baseQuery += ` AND (p.nombre ILIKE $${++paramCount} OR p.descripcion ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    if (categoria_id) {
      baseQuery += ` AND p.categoria_id = $${++paramCount}`;
      queryParams.push(categoria_id);
    }

    if (activo !== undefined) {
      baseQuery += ` AND p.activo = $${++paramCount}`;
      queryParams.push(activo === 'true');
    }

    // Query para obtener productos con paginación
    const productsQuery =
      baseQuery +
      ` ORDER BY p.created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;
    queryParams.push(limit, offset);

    const productsResult = await query(productsQuery, queryParams);

    // Query para obtener total
    const totalQuery = `SELECT COUNT(*) as total FROM (${baseQuery}) as subquery`;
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

    res.json(createPaginatedResponse(productsWithSkus, page, limit, total));
  } catch (error) {
    console.error('Error al obtener productos del vendedor:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Crear nuevo producto
export const createSellerProduct = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { nombre, descripcion, precio } = req.body;

    // Validaciones básicas
    if (!nombre || nombre.trim().length < 2) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'El nombre del producto debe tener al menos 2 caracteres'
          )
        );
    }

    if (!precio || precio <= 0) {
      return res
        .status(400)
        .json(createErrorResponse('El precio debe ser mayor a 0'));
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

    // Crear el producto
    const productResult = await query(
      `
      INSERT INTO products (
        seller_id, nombre, descripcion, precio, categoria, activo
      ) VALUES ($1, $2, $3, $4, $5, true)
      RETURNING *
      `,
      [sellerId, nombre.trim(), descripcion?.trim() || null, precio, 'General']
    );

    res
      .status(201)
      .json(
        createSuccessResponse(
          productResult.rows[0],
          'Producto creado exitosamente'
        )
      );
  } catch (error) {
    console.error('Error al crear producto:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Obtener producto específico
export const getSellerProduct = async (req: Request, res: Response) => {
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

    // Obtener el producto
    const result = await query(
      `
      SELECT 
        p.*,
        c.nombre as categoria_nombre
      FROM products p
      LEFT JOIN categories c ON p.categoria_id = c.id
      WHERE p.id = $1 AND p.seller_id = $2
      `,
      [id, sellerId]
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Producto no encontrado'));
    }

    const product = result.rows[0];

    // Obtener SKUs del producto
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
        imagen_url,
        created_at,
        updated_at
      FROM product_skus 
      WHERE product_id = $1
      ORDER BY nombre ASC
      `,
      [id]
    );

    product.skus = skusResult.rows;
    product.total_skus = skusResult.rows.length;

    res.json(createSuccessResponse(product));
  } catch (error) {
    console.error('Error al obtener producto:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Actualizar producto
export const updateSellerProduct = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { id } = req.params;
    const {
      nombre,
      descripcion,
      precio,
      imagen_url,
      categoria_id,
      stock,
      destacado,
      activo,
      sku_code,
    } = req.body;

    // Validaciones
    if (nombre && nombre.trim().length < 2) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'El nombre del producto debe tener al menos 2 caracteres'
          )
        );
    }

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
    const existingProduct = await query(
      'SELECT id FROM products WHERE id = $1 AND seller_id = $2',
      [id, sellerId]
    );

    if (existingProduct.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Producto no encontrado'));
    }

    // Verificar si el nuevo nombre ya existe (si se está actualizando)
    if (nombre) {
      const duplicateName = await query(
        'SELECT id FROM products WHERE seller_id = $1 AND nombre = $2 AND id != $3',
        [sellerId, nombre.trim(), id]
      );

      if (duplicateName.rows.length > 0) {
        return res
          .status(409)
          .json(createErrorResponse('Ya existe un producto con ese nombre'));
      }
    }

    // Verificar categoría si se proporciona
    if (categoria_id) {
      const categoryResult = await query(
        'SELECT id FROM categories WHERE id = $1 AND seller_id = $2',
        [categoria_id, sellerId]
      );

      if (categoryResult.rows.length === 0) {
        return res
          .status(400)
          .json(
            createErrorResponse(
              'La categoría no existe o no pertenece a este vendedor'
            )
          );
      }
    }

    // Verificar SKU si se proporciona
    if (sku_code) {
      const existingSku = await query(
        'SELECT id FROM products WHERE sku_code = $1 AND id != $2 UNION SELECT id FROM product_skus WHERE sku_code = $1',
        [sku_code, id]
      );

      if (existingSku.rows.length > 0) {
        return res
          .status(409)
          .json(createErrorResponse('El código SKU ya está en uso'));
      }
    }

    // Construir query de actualización dinámicamente
    const updateFields = [];
    const values = [];
    let paramCount = 1;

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
    if (imagen_url !== undefined) {
      updateFields.push(`imagen_url = $${paramCount++}`);
      values.push(imagen_url || null);
    }
    if (categoria_id !== undefined) {
      updateFields.push(`categoria_id = $${paramCount++}`);
      values.push(categoria_id || null);
    }
    if (stock !== undefined) {
      updateFields.push(`stock = $${paramCount++}`);
      values.push(stock);
    }
    if (destacado !== undefined) {
      updateFields.push(`destacado = $${paramCount++}`);
      values.push(destacado);
    }
    if (activo !== undefined) {
      updateFields.push(`activo = $${paramCount++}`);
      values.push(activo);
    }
    if (sku_code !== undefined) {
      updateFields.push(`sku_code = $${paramCount++}`);
      values.push(sku_code || null);
    }

    if (updateFields.length === 0) {
      return res
        .status(400)
        .json(
          createErrorResponse('No se proporcionaron campos para actualizar')
        );
    }

    values.push(id, sellerId);
    const updateQuery = `
      UPDATE products 
      SET ${updateFields.join(', ')}, updated_at = NOW()
      WHERE id = $${paramCount} AND seller_id = $${paramCount + 1}
      RETURNING *
    `;

    const result = await query(updateQuery, values);

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Producto no encontrado'));
    }

    res.json(
      createSuccessResponse(result.rows[0], 'Producto actualizado exitosamente')
    );
  } catch (error) {
    console.error('Error al actualizar producto:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Eliminar producto
export const deleteSellerProduct = async (req: Request, res: Response) => {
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

    // Verificar que el producto existe y pertenece al vendedor
    const existingProduct = await query(
      'SELECT id FROM products WHERE id = $1 AND seller_id = $2',
      [id, sellerId]
    );

    if (existingProduct.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Producto no encontrado'));
    }

    // Verificar si hay pedidos asociados
    const ordersResult = await query(
      'SELECT COUNT(*) as count FROM order_items WHERE product_id = $1',
      [id]
    );

    if (parseInt(ordersResult.rows[0].count) > 0) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'No se puede eliminar un producto que tiene pedidos asociados'
          )
        );
    }

    // Eliminar el producto (los SKUs se eliminan automáticamente por CASCADE)
    const result = await query(
      'DELETE FROM products WHERE id = $1 AND seller_id = $2 RETURNING id',
      [id, sellerId]
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Producto no encontrado'));
    }

    res.json(createSuccessResponse(null, 'Producto eliminado exitosamente'));
  } catch (error) {
    console.error('Error al eliminar producto:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};
