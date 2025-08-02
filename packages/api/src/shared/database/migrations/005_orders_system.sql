-- Migración para agregar sistema completo de pedidos

-- Crear tabla de pedidos
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number VARCHAR(20) UNIQUE NOT NULL,
  customer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  seller_id UUID REFERENCES sellers(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'confirmado', 'en_preparacion', 'listo', 'en_camino', 'entregado', 'cancelado', 'rechazado')),
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
  tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  shipping_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  discount_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (payment_status IN ('pendiente', 'pagado', 'fallido', 'reembolsado')),
  payment_method VARCHAR(50),
  delivery_address JSONB,
  delivery_instructions TEXT,
  estimated_delivery_time TIMESTAMP WITH TIME ZONE,
  actual_delivery_time TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear tabla de items de pedido
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  sku_id UUID REFERENCES product_skus(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
  total_price DECIMAL(10,2) NOT NULL CHECK (total_price >= 0),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear tabla de historial de estados de pedidos
CREATE TABLE IF NOT EXISTS order_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL,
  previous_status VARCHAR(20),
  notes TEXT,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear tabla de notificaciones de pedidos
CREATE TABLE IF NOT EXISTS order_notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL CHECK (type IN ('order_created', 'order_confirmed', 'order_ready', 'order_delivered', 'order_cancelled', 'payment_received')),
  title VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT false,
  sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear tabla de reportes de ventas
CREATE TABLE IF NOT EXISTS sales_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id UUID REFERENCES sellers(id) ON DELETE CASCADE,
  report_type VARCHAR(30) NOT NULL CHECK (report_type IN ('daily', 'weekly', 'monthly', 'yearly', 'custom')),
  date_from DATE NOT NULL,
  date_to DATE NOT NULL,
  total_orders INTEGER NOT NULL DEFAULT 0,
  total_sales DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_items INTEGER NOT NULL DEFAULT 0,
  average_order_value DECIMAL(10,2) NOT NULL DEFAULT 0,
  top_products JSONB,
  sales_by_status JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para mejorar el rendimiento (después de crear las tablas)

-- Los índices se crearán al final de la migración

-- Triggers para actualizar updated_at
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para generar número de pedido único
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
DECLARE
  new_order_number VARCHAR(20);
  counter INTEGER := 1;
BEGIN
  -- Generar número de pedido con formato: ORD-YYYYMMDD-XXXX
  new_order_number := 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(counter::TEXT, 4, '0');
  
  -- Verificar que el número sea único
  WHILE EXISTS (SELECT 1 FROM orders WHERE order_number = new_order_number) LOOP
    counter := counter + 1;
    new_order_number := 'ORD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(counter::TEXT, 4, '0');
  END LOOP;
  
  NEW.order_number := new_order_number;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para generar número de pedido automáticamente
CREATE TRIGGER trigger_generate_order_number
  BEFORE INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION generate_order_number();

-- Función para registrar cambios de estado automáticamente
CREATE OR REPLACE FUNCTION log_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Registrar cambio de estado
  IF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
    INSERT INTO order_status_history (
      order_id,
      status,
      previous_status,
      notes,
      created_by
    ) VALUES (
      NEW.id,
      NEW.status,
      OLD.status,
      'Cambio automático de estado',
      NULL -- TODO: Obtener user_id del contexto
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para registrar cambios de estado
CREATE TRIGGER trigger_log_order_status_change
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION log_order_status_change();

-- Función para actualizar totales del pedido
CREATE OR REPLACE FUNCTION update_order_totals()
RETURNS TRIGGER AS $$
BEGIN
  -- Actualizar totales del pedido cuando se modifican items
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' OR TG_OP = 'DELETE' THEN
    UPDATE orders 
    SET 
      subtotal = (
        SELECT COALESCE(SUM(total_price), 0)
        FROM order_items 
        WHERE order_id = COALESCE(NEW.order_id, OLD.order_id)
      ),
      total_amount = (
        SELECT COALESCE(SUM(total_price), 0) + COALESCE(shipping_amount, 0) + COALESCE(tax_amount, 0) - COALESCE(discount_amount, 0)
        FROM order_items 
        WHERE order_id = COALESCE(NEW.order_id, OLD.order_id)
      )
    WHERE id = COALESCE(NEW.order_id, OLD.order_id);
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar totales automáticamente
CREATE TRIGGER trigger_update_order_totals
  AFTER INSERT OR UPDATE OR DELETE ON order_items
  FOR EACH ROW
  EXECUTE FUNCTION update_order_totals();

-- Función para verificar stock antes de crear pedido
CREATE OR REPLACE FUNCTION check_stock_before_order()
RETURNS TRIGGER AS $$
DECLARE
  available_stock INTEGER;
BEGIN
  -- Verificar stock disponible
  IF NEW.sku_id IS NOT NULL THEN
    SELECT stock INTO available_stock
    FROM product_skus
    WHERE id = NEW.sku_id;
  ELSE
    SELECT stock INTO available_stock
    FROM products
    WHERE id = NEW.product_id;
  END IF;
  
  -- Verificar si hay stock suficiente
  IF available_stock < NEW.quantity THEN
    RAISE EXCEPTION 'Stock insuficiente. Disponible: %, Solicitado: %', available_stock, NEW.quantity;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para verificar stock antes de crear item de pedido
CREATE TRIGGER trigger_check_stock_before_order
  BEFORE INSERT ON order_items
  FOR EACH ROW
  EXECUTE FUNCTION check_stock_before_order();

-- Función para actualizar inventario cuando se confirma un pedido
CREATE OR REPLACE FUNCTION update_inventory_on_order_confirmation()
RETURNS TRIGGER AS $$
DECLARE
  item RECORD;
BEGIN
  -- Solo procesar cuando el estado cambia a 'confirmado'
  IF NEW.status = 'confirmado' AND OLD.status != 'confirmado' THEN
    -- Actualizar stock para cada item del pedido
    FOR item IN 
      SELECT oi.product_id, oi.sku_id, oi.quantity
      FROM order_items oi
      WHERE oi.order_id = NEW.id
    LOOP
      -- Actualizar stock del producto o SKU
      IF item.sku_id IS NOT NULL THEN
        UPDATE product_skus 
        SET stock = stock - item.quantity
        WHERE id = item.sku_id;
        
        -- Registrar movimiento de inventario
        INSERT INTO inventory_movements (
          product_id, sku_id, seller_id, tipo_movimiento, cantidad,
          stock_anterior, stock_nuevo, motivo, referencia, created_by
        ) VALUES (
          item.product_id, item.sku_id, NEW.seller_id, 'salida', item.quantity,
          (SELECT stock + item.quantity FROM product_skus WHERE id = item.sku_id),
          (SELECT stock FROM product_skus WHERE id = item.sku_id),
          'Venta por pedido confirmado',
          NEW.order_number,
          NEW.customer_id
        );
      ELSE
        UPDATE products 
        SET stock = stock - item.quantity
        WHERE id = item.product_id;
        
        -- Registrar movimiento de inventario
        INSERT INTO inventory_movements (
          product_id, seller_id, tipo_movimiento, cantidad,
          stock_anterior, stock_nuevo, motivo, referencia, created_by
        ) VALUES (
          item.product_id, NEW.seller_id, 'salida', item.quantity,
          (SELECT stock + item.quantity FROM products WHERE id = item.product_id),
          (SELECT stock FROM products WHERE id = item.product_id),
          'Venta por pedido confirmado',
          NEW.order_number,
          NEW.customer_id
        );
      END IF;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar inventario al confirmar pedido
CREATE TRIGGER trigger_update_inventory_on_order_confirmation
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_inventory_on_order_confirmation();

-- Crear índices después de todas las tablas y triggers
CREATE INDEX IF NOT EXISTS idx_orders_seller_id ON orders(seller_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_sku_id ON order_items(sku_id);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_created_at ON order_status_history(created_at);

CREATE INDEX IF NOT EXISTS idx_order_notifications_order_id ON order_notifications(order_id);
CREATE INDEX IF NOT EXISTS idx_order_notifications_user_id ON order_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_order_notifications_read ON order_notifications(read);

CREATE INDEX IF NOT EXISTS idx_sales_reports_seller_id ON sales_reports(seller_id);
CREATE INDEX IF NOT EXISTS idx_sales_reports_date_range ON sales_reports(date_from, date_to); 