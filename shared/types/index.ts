// Tipos base para toda la aplicación
export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at?: string;
}

// Tipos de usuario
export interface User extends BaseEntity {
  email: string;
  nombre: string;
  telefono?: string;
  direccion?: string;
  role: 'admin' | 'seller' | 'customer';
  activo: boolean;
}

// Tipos de vendedor
export interface Seller extends BaseEntity {
  user_id: string;
  nombre_comercial: string;
  descripcion: string;
  direccion: string;
  telefono: string;
  email: string;
  categoria: string;
  imagen_url?: string;
  horario: Record<string, any>;
  activo: boolean;
  verificado: boolean;
  rating?: number;
  total_ventas?: number;
}

// Tipos de producto
export interface Product extends BaseEntity {
  seller_id: string;
  nombre: string;
  descripcion: string;
  precio: number;
  precio_anterior?: number;
  imagen_url?: string;
  categoria: string;
  subcategoria?: string;
  stock: number;
  stock_minimo: number;
  activo: boolean;
  destacado: boolean;
  etiquetas?: string[];
  especificaciones?: Record<string, any>;
}

// Tipos de pedido
export interface Order extends BaseEntity {
  customer_id: string;
  seller_id: string;
  estado: OrderStatus;
  total: number;
  subtotal: number;
  impuestos: number;
  envio: number;
  direccion_entrega: string;
  email: string;
  nombre: string;
  telefono: string;
  notas?: string;
  metodo_pago?: string;
  fecha_entrega?: string;
}

export type OrderStatus = 
  | 'pendiente'
  | 'confirmado'
  | 'en_preparacion'
  | 'listo'
  | 'en_camino'
  | 'entregado'
  | 'cancelado'
  | 'reembolsado';

// Tipos de items de pedido
export interface OrderItem extends BaseEntity {
  order_id: string;
  product_id: string;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  precio_total: number;
}

// Tipos de carrito
export interface CartItem {
  product: Product;
  cantidad: number;
  seller_id: string;
}

export interface Cart {
  items: CartItem[];
  seller_id?: string;
}

// Tipos de categoría
export interface Category extends BaseEntity {
  nombre: string;
  descripcion: string;
  imagen_url?: string;
  activa: boolean;
  orden: number;
  parent_id?: string;
}

// Tipos de reseña
export interface Review extends BaseEntity {
  customer_id: string;
  product_id: string;
  order_id: string;
  rating: number;
  titulo: string;
  comentario: string;
  aprobada: boolean;
}

// Tipos de notificación
export interface Notification extends BaseEntity {
  user_id: string;
  tipo: 'order' | 'system' | 'marketing';
  titulo: string;
  mensaje: string;
  leida: boolean;
  data?: Record<string, any>;
}

// Tipos de configuración
export interface AppConfig {
  nombre: string;
  descripcion: string;
  logo_url?: string;
  favicon_url?: string;
  contact_email: string;
  contact_phone: string;
  social_media?: Record<string, string>;
  features: {
    reviews: boolean;
    wishlist: boolean;
    coupons: boolean;
    analytics: boolean;
  };
}

// Tipos de respuesta API
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Tipos de filtros
export interface ProductFilters {
  categoria?: string;
  subcategoria?: string;
  precio_min?: number;
  precio_max?: number;
  rating_min?: number;
  destacado?: boolean;
  etiquetas?: string[];
  seller_id?: string;
  search?: string;
}

export interface OrderFilters {
  estado?: OrderStatus;
  fecha_inicio?: string;
  fecha_fin?: string;
  seller_id?: string;
  customer_id?: string;
}

// Tipos de analytics
export interface Analytics {
  ventas_totales: number;
  pedidos_totales: number;
  productos_vendidos: number;
  clientes_activos: number;
  ingresos_mensuales: number;
  productos_populares: Product[];
  ventas_por_categoria: Array<{
    categoria: string;
    total: number;
  }>;
} 