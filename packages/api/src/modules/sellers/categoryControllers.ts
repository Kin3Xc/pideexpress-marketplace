import { Request, Response } from 'express';
import { query } from '@/shared/database/connection';
import {
  createSuccessResponse,
  createErrorResponse,
  createPaginatedResponse,
} from '@marketplace/shared';

// Listar categorías del vendedor
export const getSellerCategories = async (req: Request, res: Response) => {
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

    // Parámetros de paginación
    const page = parseInt((req.query['page'] as string) || '1');
    const limit = parseInt((req.query['limit'] as string) || '20');
    const offset = (page - 1) * limit;

    // Obtener categorías con paginación
    const categoriesResult = await query(
      `
      SELECT 
        id,
        nombre,
        descripcion,
        imagen_url,
        activa,
        orden,
        parent_id,
        created_at,
        updated_at
      FROM categories 
      WHERE seller_id = $1
      ORDER BY orden ASC, nombre ASC
      LIMIT $2 OFFSET $3
      `,
      [sellerId, limit, offset]
    );

    // Obtener total de categorías
    const totalResult = await query(
      'SELECT COUNT(*) as total FROM categories WHERE seller_id = $1',
      [sellerId]
    );

    const total = parseInt(totalResult.rows[0].total);

    res.json(
      createPaginatedResponse(categoriesResult.rows, page, limit, total)
    );
  } catch (error) {
    console.error('Error al obtener categorías del vendedor:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Crear nueva categoría
export const createSellerCategory = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { nombre, descripcion, imagen_url, parent_id, orden } = req.body;

    // Validaciones
    if (!nombre || nombre.trim().length < 2) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'El nombre de la categoría debe tener al menos 2 caracteres'
          )
        );
    }

    if (nombre.trim().length > 100) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'El nombre de la categoría no puede exceder 100 caracteres'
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

    // Verificar si ya existe una categoría con el mismo nombre
    const existingCategory = await query(
      'SELECT id FROM categories WHERE seller_id = $1 AND nombre = $2',
      [sellerId, nombre.trim()]
    );

    if (existingCategory.rows.length > 0) {
      return res
        .status(409)
        .json(createErrorResponse('Ya existe una categoría con ese nombre'));
    }

    // Verificar parent_id si se proporciona
    if (parent_id) {
      const parentCategory = await query(
        'SELECT id FROM categories WHERE id = $1 AND seller_id = $2',
        [parent_id, sellerId]
      );

      if (parentCategory.rows.length === 0) {
        return res
          .status(400)
          .json(
            createErrorResponse(
              'La categoría padre no existe o no pertenece a este vendedor'
            )
          );
      }
    }

    // Crear la categoría
    const result = await query(
      `
      INSERT INTO categories (
        seller_id, nombre, descripcion, imagen_url, parent_id, orden, activa
      ) VALUES ($1, $2, $3, $4, $5, $6, true)
      RETURNING *
      `,
      [
        sellerId,
        nombre.trim(),
        descripcion?.trim() || null,
        imagen_url || null,
        parent_id || null,
        orden || 0,
      ]
    );

    res
      .status(201)
      .json(
        createSuccessResponse(result.rows[0], 'Categoría creada exitosamente')
      );
  } catch (error) {
    console.error('Error al crear categoría:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Obtener categoría específica
export const getSellerCategory = async (req: Request, res: Response) => {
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

    // Obtener la categoría
    const result = await query(
      `
      SELECT 
        id,
        nombre,
        descripcion,
        imagen_url,
        activa,
        orden,
        parent_id,
        created_at,
        updated_at
      FROM categories 
      WHERE id = $1 AND seller_id = $2
      `,
      [id, sellerId]
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Categoría no encontrada'));
    }

    // Obtener subcategorías si las hay
    const subcategoriesResult = await query(
      `
      SELECT 
        id,
        nombre,
        descripcion,
        imagen_url,
        activa,
        orden
      FROM categories 
      WHERE parent_id = $1 AND seller_id = $2
      ORDER BY orden ASC, nombre ASC
      `,
      [id, sellerId]
    );

    const category = result.rows[0];
    category.subcategorias = subcategoriesResult.rows;

    res.json(createSuccessResponse(category));
  } catch (error) {
    console.error('Error al obtener categoría:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Actualizar categoría
export const updateSellerCategory = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res
        .status(401)
        .json(createErrorResponse('Usuario no autenticado'));
    }

    const { id } = req.params;
    const { nombre, descripcion, imagen_url, parent_id, orden, activa } =
      req.body;

    // Validaciones
    if (nombre && nombre.trim().length < 2) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'El nombre de la categoría debe tener al menos 2 caracteres'
          )
        );
    }

    if (nombre && nombre.trim().length > 100) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'El nombre de la categoría no puede exceder 100 caracteres'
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

    // Verificar que la categoría existe y pertenece al vendedor
    const existingCategory = await query(
      'SELECT id FROM categories WHERE id = $1 AND seller_id = $2',
      [id, sellerId]
    );

    if (existingCategory.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Categoría no encontrada'));
    }

    // Verificar si el nuevo nombre ya existe (si se está actualizando)
    if (nombre) {
      const duplicateName = await query(
        'SELECT id FROM categories WHERE seller_id = $1 AND nombre = $2 AND id != $3',
        [sellerId, nombre.trim(), id]
      );

      if (duplicateName.rows.length > 0) {
        return res
          .status(409)
          .json(createErrorResponse('Ya existe una categoría con ese nombre'));
      }
    }

    // Verificar parent_id si se proporciona
    if (parent_id) {
      // No permitir que una categoría sea padre de sí misma
      if (parent_id === id) {
        return res
          .status(400)
          .json(
            createErrorResponse('Una categoría no puede ser padre de sí misma')
          );
      }

      const parentCategory = await query(
        'SELECT id FROM categories WHERE id = $1 AND seller_id = $2',
        [parent_id, sellerId]
      );

      if (parentCategory.rows.length === 0) {
        return res
          .status(400)
          .json(
            createErrorResponse(
              'La categoría padre no existe o no pertenece a este vendedor'
            )
          );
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
    if (imagen_url !== undefined) {
      updateFields.push(`imagen_url = $${paramCount++}`);
      values.push(imagen_url || null);
    }
    if (parent_id !== undefined) {
      updateFields.push(`parent_id = $${paramCount++}`);
      values.push(parent_id || null);
    }
    if (orden !== undefined) {
      updateFields.push(`orden = $${paramCount++}`);
      values.push(orden);
    }
    if (activa !== undefined) {
      updateFields.push(`activa = $${paramCount++}`);
      values.push(activa);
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
      UPDATE categories 
      SET ${updateFields.join(', ')}, updated_at = NOW()
      WHERE id = $${paramCount} AND seller_id = $${paramCount + 1}
      RETURNING *
    `;

    const result = await query(updateQuery, values);

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Categoría no encontrada'));
    }

    res.json(
      createSuccessResponse(
        result.rows[0],
        'Categoría actualizada exitosamente'
      )
    );
  } catch (error) {
    console.error('Error al actualizar categoría:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

// Eliminar categoría
export const deleteSellerCategory = async (req: Request, res: Response) => {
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

    // Verificar que la categoría existe y pertenece al vendedor
    const existingCategory = await query(
      'SELECT id FROM categories WHERE id = $1 AND seller_id = $2',
      [id, sellerId]
    );

    if (existingCategory.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Categoría no encontrada'));
    }

    // Verificar si hay subcategorías
    const subcategories = await query(
      'SELECT COUNT(*) as count FROM categories WHERE parent_id = $1 AND seller_id = $2',
      [id, sellerId]
    );

    if (parseInt(subcategories.rows[0].count) > 0) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'No se puede eliminar una categoría que tiene subcategorías'
          )
        );
    }

    // Verificar si hay productos en esta categoría
    const products = await query(
      'SELECT COUNT(*) as count FROM products WHERE categoria_id = $1 AND seller_id = $2',
      [id, sellerId]
    );

    if (parseInt(products.rows[0].count) > 0) {
      return res
        .status(400)
        .json(
          createErrorResponse(
            'No se puede eliminar una categoría que tiene productos'
          )
        );
    }

    // Eliminar la categoría
    const result = await query(
      'DELETE FROM categories WHERE id = $1 AND seller_id = $2 RETURNING id',
      [id, sellerId]
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json(createErrorResponse('Categoría no encontrada'));
    }

    res.json(createSuccessResponse(null, 'Categoría eliminada exitosamente'));
  } catch (error) {
    console.error('Error al eliminar categoría:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};
