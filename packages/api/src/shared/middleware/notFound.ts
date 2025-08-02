import { Request, Response, NextFunction } from 'express';
import { ERROR_MESSAGES } from '@marketplace/shared';

export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  res.status(404).json({
    success: false,
    error: ERROR_MESSAGES.NOT_FOUND,
    message: `Ruta ${req.method} ${req.originalUrl} no encontrada`,
  });
}; 