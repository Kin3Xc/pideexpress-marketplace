-- Migración para agregar tabla de SKUs de productos
-- Crear tabla de SKUs de productos
CREATE TABLE IF NOT EXISTS product_skus (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  sku_code VARCHAR(50) UNIQUE NOT NULL,
  nombre VARCHAR(200) NOT NULL,
  descripcion TEXT,
  precio DECIMAL(10,2) NOT NULL CHECK (precio >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  stock_minimo INTEGER DEFAULT 5,
  activo BOOLEAN DEFAULT true,
  atributos JSONB DEFAULT '{}', -- Color, talla, etc.
  imagen_url VARCHAR(500),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para mejorar el rendimiento
CREATE INDEX IF NOT EXISTS idx_product_skus_product_id ON product_skus(product_id);
CREATE INDEX IF NOT EXISTS idx_product_skus_sku_code ON product_skus(sku_code);
CREATE INDEX IF NOT EXISTS idx_product_skus_activo ON product_skus(activo);
CREATE INDEX IF NOT EXISTS idx_product_skus_precio ON product_skus(precio);
CREATE INDEX IF NOT EXISTS idx_product_skus_stock ON product_skus(stock);

-- Trigger para actualizar updated_at
CREATE TRIGGER update_product_skus_updated_at BEFORE UPDATE ON product_skus FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Agregar campo sku_code a la tabla products para SKU principal
ALTER TABLE products ADD COLUMN IF NOT EXISTS sku_code VARCHAR(50) UNIQUE;
CREATE INDEX IF NOT EXISTS idx_products_sku_code ON products(sku_code); 