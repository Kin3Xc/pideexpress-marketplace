import { Request, Response, NextFunction } from 'express';
import { ERROR_MESSAGES } from '@marketplace/shared';

export const errorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('Error:', error);

  // Error de validación
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: ERROR_MESSAGES.VALIDATION_ERROR,
      message: error.message,
    });
  }

  // Error de base de datos
  if (error.code === '23505') {
    return res.status(409).json({
      success: false,
      error: 'Conflicto de datos',
      message: 'El recurso ya existe',
    });
  }

  // Error de JWT
  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: ERROR_MESSAGES.AUTHENTICATION_ERROR,
      message: 'Token inválido',
    });
  }

  // Error de JWT expirado
  if (error.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: ERROR_MESSAGES.AUTHENTICATION_ERROR,
      message: 'Token expirado',
    });
  }

  // Error por defecto
  res.status(500).json({
    success: false,
    error: ERROR_MESSAGES.INTERNAL_ERROR,
    message: process.env.NODE_ENV === 'production' 
      ? 'Error interno del servidor' 
      : error.message,
  });
}; 