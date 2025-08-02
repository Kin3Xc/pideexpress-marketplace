import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '@/shared/database/connection';
import { createSuccessResponse, createErrorResponse, isValidEmail, isValidPassword } from '@marketplace/shared';

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, nombre, telefono, direccion } = req.body;

    // Validaciones
    if (!email || !password || !nombre) {
      return res.status(400).json(createErrorResponse('Datos requeridos faltantes'));
    }

    if (!isValidEmail(email)) {
      return res.status(400).json(createErrorResponse('Email inválido'));
    }

    if (!isValidPassword(password)) {
      return res.status(400).json(createErrorResponse('Contraseña debe tener al menos 8 caracteres'));
    }

    // Verificar si el usuario ya existe
    const existingUser = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(409).json(createErrorResponse('El usuario ya existe'));
    }

    // Hash de la contraseña
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Crear usuario
    const result = await query(
      'INSERT INTO users (email, password_hash, nombre, telefono, direccion) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, nombre, role',
      [email, passwordHash, nombre, telefono, direccion]
    );

    const user = result.rows[0];

    // Generar token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env['JWT_SECRET'] || 'fallback-secret',
      { expiresIn: '7d' }
    );

    res.status(201).json(createSuccessResponse({
      user: { id: user.id, email: user.email, nombre: user.nombre, role: user.role },
      token
    }, 'Usuario registrado exitosamente'));

  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Validaciones
    if (!email || !password) {
      return res.status(400).json(createErrorResponse('Email y contraseña son requeridos'));
    }

    // Buscar usuario
    const result = await query(
      'SELECT id, email, password_hash, nombre, role, activo FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json(createErrorResponse('Credenciales inválidas'));
    }

    const user = result.rows[0];

    if (!user.activo) {
      return res.status(401).json(createErrorResponse('Usuario desactivado'));
    }

    // Verificar contraseña
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json(createErrorResponse('Credenciales inválidas'));
    }

    // Generar token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env['JWT_SECRET'] || 'fallback-secret',
      { expiresIn: '7d' }
    );

    res.json(createSuccessResponse({
      user: { id: user.id, email: user.email, nombre: user.nombre, role: user.role },
      token
    }, 'Inicio de sesión exitoso'));

  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    // En una implementación real, aquí podrías invalidar el token
    res.json(createSuccessResponse(null, 'Cerrar sesión exitoso'));
  } catch (error) {
    console.error('Error en logout:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
};

export const getProfile = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json(createErrorResponse('Usuario no autenticado'));
    }

    const result = await query(
      'SELECT id, email, nombre, telefono, direccion, role, activo, created_at FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json(createErrorResponse('Usuario no encontrado'));
    }

    const user = result.rows[0];
    res.json(createSuccessResponse(user));

  } catch (error) {
    console.error('Error al obtener perfil:', error);
    res.status(500).json(createErrorResponse('Error interno del servidor'));
  }
}; 