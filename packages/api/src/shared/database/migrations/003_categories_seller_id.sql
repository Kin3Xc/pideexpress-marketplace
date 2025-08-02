-- Migración para agregar seller_id a categories y categoria_id a products

-- Agregar seller_id a la tabla categories
ALTER TABLE categories ADD COLUMN IF NOT EXISTS seller_id UUID REFERENCES sellers(id) ON DELETE CASCADE;

-- Crear índice para seller_id en categories
CREATE INDEX IF NOT EXISTS idx_categories_seller_id ON categories(seller_id);

-- Agregar categoria_id a la tabla products
ALTER TABLE products ADD COLUMN IF NOT EXISTS categoria_id UUID REFERENCES categories(id) ON DELETE SET NULL;

-- Crear índice para categoria_id en products
CREATE INDEX IF NOT EXISTS idx_products_categoria_id ON products(categoria_id);

-- Actualizar productos existentes para que tengan una categoría por defecto
-- Primero crear categorías por defecto para los vendedores existentes
INSERT INTO categories (seller_id, nombre, descripcion, activa, orden)
SELECT 
  s.id as seller_id,
  'General' as nombre,
  'Categoría general para productos sin categoría específica' as descripcion,
  true as activa,
  0 as orden
FROM sellers s
WHERE NOT EXISTS (
  SELECT 1 FROM categories c WHERE c.seller_id = s.id AND c.nombre = 'General'
);

-- Asignar productos a la categoría 'General' de su vendedor
UPDATE products 
SET categoria_id = c.id
FROM categories c
WHERE products.seller_id = c.seller_id 
  AND c.nombre = 'General'
  AND products.categoria_id IS NULL; 