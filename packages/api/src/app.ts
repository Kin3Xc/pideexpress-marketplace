import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

// Importar configuración de base de datos
import { testConnection } from '@/shared/database/connection';

// Importar rutas de módulos
import authRoutes from '@/modules/auth/routes';
import catalogRoutes from '@/modules/catalog/routes';
import ordersRoutes from '@/modules/orders/routes';
import marketplaceRoutes from '@/modules/marketplace/routes';
import sellersRoutes from '@/modules/sellers/routes';

// Importar middleware de autenticación
import { authMiddleware } from '@/shared/middleware/auth';
import { requireSellerRole } from '@/shared/middleware/sellerAuth';
import { errorHandler } from '@/shared/middleware/error';
import { notFoundHandler } from '@/shared/middleware/notFound';

// Importar constantes
import { API_CONFIG, ERROR_MESSAGES } from '@marketplace/shared';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Configuración de rate limiting
const limiter = rateLimit({
  windowMs: API_CONFIG.RATE_LIMIT.WINDOW_MS,
  max: API_CONFIG.RATE_LIMIT.MAX_REQUESTS,
  message: {
    error: ERROR_MESSAGES.RATE_LIMIT_ERROR,
  },
});

// Middleware de seguridad y configuración
app.use(helmet());
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || [
      'http://localhost:3000',
    ],
    credentials: true,
  })
);
app.use(limiter);
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// API Routes
app.use(`${API_CONFIG.PREFIX}/${API_CONFIG.VERSION}/auth`, authRoutes);
app.use(
  `${API_CONFIG.PREFIX}/${API_CONFIG.VERSION}/catalog`,
  authMiddleware,
  catalogRoutes
);
app.use(
  `${API_CONFIG.PREFIX}/${API_CONFIG.VERSION}/orders`,
  authMiddleware,
  ordersRoutes
);
app.use(
  `${API_CONFIG.PREFIX}/${API_CONFIG.VERSION}/marketplace`,
  marketplaceRoutes
);
app.use(
  `${API_CONFIG.PREFIX}/${API_CONFIG.VERSION}/sellers`,
  authMiddleware,
  requireSellerRole,
  sellersRoutes
);

// Middleware de manejo de errores
app.use(notFoundHandler);
app.use(errorHandler);

// Función para iniciar el servidor
const startServer = async () => {
  try {
    // Probar conexión a la base de datos
    const dbConnected = await testConnection();
    if (!dbConnected) {
      console.error('❌ No se pudo conectar a la base de datos');
      process.exit(1);
    }

    // Iniciar servidor
    app.listen(PORT, () => {
      console.log(`🚀 Servidor API iniciado en puerto ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(
        `🔗 API Base URL: http://localhost:${PORT}${API_CONFIG.PREFIX}/${API_CONFIG.VERSION}`
      );
      console.log(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
};

// Manejo de señales para cerrar el servidor gracefully
process.on('SIGTERM', () => {
  console.log('🛑 Recibida señal SIGTERM, cerrando servidor...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🛑 Recibida señal SIGINT, cerrando servidor...');
  process.exit(0);
});

// Manejo de errores no capturados
process.on('uncaughtException', error => {
  console.error('❌ Error no capturado:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Promesa rechazada no manejada:', reason);
  process.exit(1);
});

// Iniciar servidor
startServer();

export default app;
