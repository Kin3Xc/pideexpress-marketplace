import { Request, Response, NextFunction } from 'express';
import { ERROR_MESSAGES } from '@marketplace/shared';

export const requireSellerRole = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: ERROR_MESSAGES.UNAUTHORIZED,
      message: 'Autenticación requerida',
    });
  }

  if (req.user.role !== 'seller') {
    return res.status(403).json({
      success: false,
      error: ERROR_MESSAGES.UNAUTHORIZED,
      message: 'Acceso denegado. Solo vendedores pueden acceder a este recurso',
    });
  }

  next();
};
