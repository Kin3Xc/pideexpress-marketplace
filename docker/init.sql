-- Conectar a la base de datos marketplace (ya creada por Docker)
\c marketplace;

-- Crear la tabla de comercios
CREATE TABLE IF NOT EXISTS public.comercios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  usuario_id uuid,
  nombre text NOT NULL,
  descripcion text,
  direccion text,
  telefono text,
  email text,
  imagen_url text,
  categoria text,
  activo boolean DEFAULT true
);

-- Crear la tabla de productos
CREATE TABLE IF NOT EXISTS public.productos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  comercio_id uuid REFERENCES public.comercios(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  descripcion text,
  precio numeric NOT NULL,
  imagen_url text,
  categoria text,
  stock integer DEFAULT 0,
  activo boolean DEFAULT true,
  destacado boolean DEFAULT false
);

-- Crear la tabla de pedidos
CREATE TABLE IF NOT EXISTS public.pedidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  usuario_id uuid,
  comercio_id uuid REFERENCES public.comercios(id) ON DELETE SET NULL,
  estado text DEFAULT 'pendiente',
  total numeric NOT NULL,
  direccion text,
  nombre text,
  email text,
  telefono text,
  notas text
);

-- Crear la tabla de items de pedidos
CREATE TABLE IF NOT EXISTS public.pedido_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid REFERENCES public.pedidos(id) ON DELETE CASCADE,
  producto_id uuid REFERENCES public.productos(id) ON DELETE SET NULL,
  nombre text NOT NULL,
  cantidad integer NOT NULL,
  precio numeric NOT NULL
);

-- Insertar datos de ejemplo
INSERT INTO public.comercios (nombre, descripcion, direccion, telefono, imagen_url, categoria, activo) VALUES
('Panadería La Delicia', 'Panadería artesanal con productos frescos todos los días.', 'Calle 123 #45-67, Ciudad', '3001234567', 'https://images.unsplash.com/photo-1504674900247-0877df9cc836', 'Panadería', true),
('Café Central', 'Cafetería con el mejor café de la ciudad y repostería casera.', 'Carrera 10 #20-30, Ciudad', '3019876543', 'https://images.unsplash.com/photo-1511920170033-f8396924c348', 'Cafetería', true)
ON CONFLICT DO NOTHING;

-- Obtener los IDs de los comercios insertados
DO $$
DECLARE
    panaderia_id uuid;
    cafe_id uuid;
BEGIN
    SELECT id INTO panaderia_id FROM public.comercios WHERE nombre = 'Panadería La Delicia' LIMIT 1;
    SELECT id INTO cafe_id FROM public.comercios WHERE nombre = 'Café Central' LIMIT 1;

    -- Insertar productos de ejemplo
    INSERT INTO public.productos (nombre, descripcion, precio, imagen_url, categoria, stock, activo, destacado, comercio_id) VALUES
    ('Pan de chocolate', 'Pan dulce relleno de chocolate.', 3500, 'https://images.unsplash.com/photo-1502741338009-cac2772e18bc', 'Panadería', 50, true, true, panaderia_id),
    ('Croissant', 'Croissant de mantequilla recién horneado.', 3000, 'https://images.unsplash.com/photo-1464306076886-debca5e8a6b0', 'Panadería', 40, true, true, panaderia_id),
    ('Café americano', 'Café negro tradicional.', 2500, 'https://images.unsplash.com/photo-1519125323398-675f0ddb6308', 'Cafetería', 100, true, true, cafe_id),
    ('Torta de zanahoria', 'Porción de torta de zanahoria con glaseado.', 4000, 'https://images.unsplash.com/photo-1504674900247-0877df9cc836', 'Cafetería', 30, true, true, cafe_id)
    ON CONFLICT DO NOTHING;
END $$; 