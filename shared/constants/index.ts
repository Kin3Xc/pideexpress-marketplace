// Constantes de la aplicación
export const APP_CONFIG = {
  NAME: 'Marketplace Local',
  DESCRIPTION: 'Tu marketplace local para descubrir y comprar de los mejores comercios',
  VERSION: '1.0.0',
  CONTACT_EMAIL: 'contacto@marketplace.local',
  CONTACT_PHONE: '+57 300 123 4567',
} as const;

// Estados de pedidos
export const ORDER_STATUS = {
  PENDIENTE: 'pendiente',
  CONFIRMADO: 'confirmado',
  EN_PREPARACION: 'en_preparacion',
  LISTO: 'listo',
  EN_CAMINO: 'en_camino',
  ENTREGADO: 'entregado',
  CANCELADO: 'cancelado',
  REEMBOLSADO: 'reembolsado',
} as const;

// Roles de usuario
export const USER_ROLES = {
  ADMIN: 'admin',
  SELLER: 'seller',
  CUSTOMER: 'customer',
} as const;

// Categorías principales
export const MAIN_CATEGORIES = [
  {
    id: 'comida',
    nombre: 'Comida',
    icon: '🍽️',
    color: 'orange',
  },
  {
    id: 'licores',
    nombre: 'Licores',
    icon: '🍷',
    color: 'purple',
  },
  {
    id: 'droguerias',
    nombre: 'Droguerías',
    icon: '💊',
    color: 'red',
  },
  {
    id: 'supermercado',
    nombre: 'Supermercado',
    icon: '🛒',
    color: 'green',
  },
  {
    id: 'ropa',
    nombre: 'Ropa',
    icon: '👕',
    color: 'blue',
  },
  {
    id: 'tecnologia',
    nombre: 'Tecnología',
    icon: '📱',
    color: 'gray',
  },
] as const;

// Configuración de paginación
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

// Configuración de archivos
export const FILE_CONFIG = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  UPLOAD_PATH: '/uploads',
} as const;

// Configuración de emails
export const EMAIL_CONFIG = {
  FROM: 'Marketplace Local <noreply@marketplace.local>',
  SUBJECTS: {
    ORDER_CONFIRMATION: 'Confirmación de Pedido',
    ORDER_STATUS_UPDATE: 'Actualización de Pedido',
    NEW_ORDER_NOTIFICATION: '¡Nuevo Pedido Recibido!',
    WELCOME: '¡Bienvenido a Marketplace Local!',
    PASSWORD_RESET: 'Restablecer Contraseña',
  },
} as const;

// Configuración de validación
export const VALIDATION = {
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 128,
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 100,
  DESCRIPTION_MAX_LENGTH: 500,
  PHONE_REGEX: /^\+?[1-9]\d{1,14}$/,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

// Configuración de precios
export const PRICING = {
  MIN_PRICE: 0,
  MAX_PRICE: 1000000,
  CURRENCY: 'COP',
  DECIMAL_PLACES: 2,
} as const;

// Configuración de stock
export const STOCK = {
  MIN_STOCK: 0,
  MAX_STOCK: 999999,
  DEFAULT_STOCK_MINIMO: 5,
} as const;

// Configuración de rating
export const RATING = {
  MIN: 1,
  MAX: 5,
  DECIMAL_PLACES: 1,
} as const;

// Configuración de cache
export const CACHE = {
  TTL: {
    PRODUCTS: 300, // 5 minutos
    CATEGORIES: 3600, // 1 hora
    SELLERS: 1800, // 30 minutos
    USER_PROFILE: 600, // 10 minutos
  },
} as const;

// Configuración de API
export const API_CONFIG = {
  VERSION: 'v1',
  PREFIX: '/api',
  TIMEOUT: 30000, // 30 segundos
  RATE_LIMIT: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutos
    MAX_REQUESTS: 100,
  },
} as const;

// Configuración de seguridad
export const SECURITY = {
  JWT_EXPIRES_IN: '7d',
  REFRESH_TOKEN_EXPIRES_IN: '30d',
  SESSION_TIMEOUT: 24 * 60 * 60 * 1000, // 24 horas
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_DURATION: 15 * 60 * 1000, // 15 minutos
} as const;

// Configuración de notificaciones
export const NOTIFICATION_TYPES = {
  ORDER: 'order',
  SYSTEM: 'system',
  MARKETING: 'marketing',
} as const;

// Configuración de analytics
export const ANALYTICS = {
  DATE_RANGES: {
    TODAY: 'today',
    WEEK: 'week',
    MONTH: 'month',
    QUARTER: 'quarter',
    YEAR: 'year',
  },
  METRICS: {
    SALES: 'sales',
    ORDERS: 'orders',
    PRODUCTS: 'products',
    CUSTOMERS: 'customers',
    REVENUE: 'revenue',
  },
} as const;

// Mensajes de error
export const ERROR_MESSAGES = {
  UNAUTHORIZED: 'No tienes permisos para realizar esta acción',
  NOT_FOUND: 'Recurso no encontrado',
  VALIDATION_ERROR: 'Datos de entrada inválidos',
  INTERNAL_ERROR: 'Error interno del servidor',
  DATABASE_ERROR: 'Error en la base de datos',
  FILE_UPLOAD_ERROR: 'Error al subir el archivo',
  EMAIL_ERROR: 'Error al enviar el email',
  AUTHENTICATION_ERROR: 'Error de autenticación',
  RATE_LIMIT_ERROR: 'Demasiadas solicitudes, intenta más tarde',
} as const;

// Mensajes de éxito
export const SUCCESS_MESSAGES = {
  CREATED: 'Recurso creado exitosamente',
  UPDATED: 'Recurso actualizado exitosamente',
  DELETED: 'Recurso eliminado exitosamente',
  LOGIN: 'Inicio de sesión exitoso',
  LOGOUT: 'Cerrar sesión exitoso',
  PASSWORD_RESET: 'Contraseña restablecida exitosamente',
  EMAIL_SENT: 'Email enviado exitosamente',
  ORDER_CREATED: 'Pedido creado exitosamente',
  ORDER_UPDATED: 'Pedido actualizado exitosamente',
} as const; 