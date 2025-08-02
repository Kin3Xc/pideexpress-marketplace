-- Migración para agregar tabla de movimientos de inventario

-- Crear tabla de movimientos de inventario
CREATE TABLE IF NOT EXISTS inventory_movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  sku_id UUID REFERENCES product_skus(id) ON DELETE CASCADE,
  seller_id UUID REFERENCES sellers(id) ON DELETE CASCADE,
  tipo_movimiento VARCHAR(20) NOT NULL CHECK (tipo_movimiento IN ('entrada', 'salida', 'ajuste', 'transferencia')),
  cantidad INTEGER NOT NULL,
  stock_anterior INTEGER NOT NULL,
  stock_nuevo INTEGER NOT NULL,
  motivo VARCHAR(100),
  referencia VARCHAR(100), -- ID de pedido, factura, etc.
  notas TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES users(id)
);

-- Crear tabla de alertas de inventario
CREATE TABLE IF NOT EXISTS inventory_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  sku_id UUID REFERENCES product_skus(id) ON DELETE CASCADE,
  seller_id UUID REFERENCES sellers(id) ON DELETE CASCADE,
  tipo_alerta VARCHAR(20) NOT NULL CHECK (tipo_alerta IN ('stock_bajo', 'stock_agotado', 'stock_excesivo')),
  mensaje TEXT NOT NULL,
  leida BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear tabla de reportes de inventario
CREATE TABLE IF NOT EXISTS inventory_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id UUID REFERENCES sellers(id) ON DELETE CASCADE,
  tipo_reporte VARCHAR(30) NOT NULL CHECK (tipo_reporte IN ('movimientos', 'stock_actual', 'productos_bajos', 'valor_inventario')),
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  datos JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para mejorar el rendimiento
CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_id ON inventory_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_sku_id ON inventory_movements(sku_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_seller_id ON inventory_movements(seller_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_tipo ON inventory_movements(tipo_movimiento);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_created_at ON inventory_movements(created_at);

CREATE INDEX IF NOT EXISTS idx_inventory_alerts_product_id ON inventory_alerts(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_alerts_sku_id ON inventory_alerts(sku_id);
CREATE INDEX IF NOT EXISTS idx_inventory_alerts_seller_id ON inventory_alerts(seller_id);
CREATE INDEX IF NOT EXISTS idx_inventory_alerts_tipo ON inventory_alerts(tipo_alerta);
CREATE INDEX IF NOT EXISTS idx_inventory_alerts_leida ON inventory_alerts(leida);

CREATE INDEX IF NOT EXISTS idx_inventory_reports_seller_id ON inventory_reports(seller_id);
CREATE INDEX IF NOT EXISTS idx_inventory_reports_tipo ON inventory_reports(tipo_reporte);
CREATE INDEX IF NOT EXISTS idx_inventory_reports_fecha ON inventory_reports(fecha_inicio, fecha_fin);

-- Triggers para actualizar updated_at
CREATE TRIGGER update_inventory_movements_updated_at BEFORE UPDATE ON inventory_movements FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_inventory_alerts_updated_at BEFORE UPDATE ON inventory_alerts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_inventory_reports_updated_at BEFORE UPDATE ON inventory_reports FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para registrar movimientos de inventario automáticamente
CREATE OR REPLACE FUNCTION register_inventory_movement()
RETURNS TRIGGER AS $$
BEGIN
  -- Registrar movimiento cuando se actualiza el stock de un producto
  IF TG_OP = 'UPDATE' AND OLD.stock != NEW.stock THEN
    INSERT INTO inventory_movements (
      product_id,
      seller_id,
      tipo_movimiento,
      cantidad,
      stock_anterior,
      stock_nuevo,
      motivo,
      created_by
    ) VALUES (
      NEW.id,
      NEW.seller_id,
      CASE 
        WHEN NEW.stock > OLD.stock THEN 'entrada'
        WHEN NEW.stock < OLD.stock THEN 'salida'
        ELSE 'ajuste'
      END,
      ABS(NEW.stock - OLD.stock),
      OLD.stock,
      NEW.stock,
      'Actualización manual de stock',
      NULL -- TODO: Obtener user_id del contexto
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Función para registrar movimientos de inventario de SKUs
CREATE OR REPLACE FUNCTION register_sku_inventory_movement()
RETURNS TRIGGER AS $$
BEGIN
  -- Registrar movimiento cuando se actualiza el stock de un SKU
  IF TG_OP = 'UPDATE' AND OLD.stock != NEW.stock THEN
    INSERT INTO inventory_movements (
      product_id,
      sku_id,
      seller_id,
      tipo_movimiento,
      cantidad,
      stock_anterior,
      stock_nuevo,
      motivo,
      created_by
    ) VALUES (
      NEW.product_id,
      NEW.id,
      (SELECT seller_id FROM products WHERE id = NEW.product_id),
      CASE 
        WHEN NEW.stock > OLD.stock THEN 'entrada'
        WHEN NEW.stock < OLD.stock THEN 'salida'
        ELSE 'ajuste'
      END,
      ABS(NEW.stock - OLD.stock),
      OLD.stock,
      NEW.stock,
      'Actualización manual de stock SKU',
      NULL -- TODO: Obtener user_id del contexto
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Función para generar alertas automáticas
CREATE OR REPLACE FUNCTION check_inventory_alerts()
RETURNS TRIGGER AS $$
BEGIN
  -- Verificar si el stock está bajo el mínimo
  IF NEW.stock <= NEW.stock_minimo AND NEW.stock > 0 THEN
    INSERT INTO inventory_alerts (
      product_id,
      seller_id,
      tipo_alerta,
      mensaje
    ) VALUES (
      NEW.id,
      NEW.seller_id,
      'stock_bajo',
      'El producto ' || NEW.nombre || ' tiene stock bajo (Stock: ' || NEW.stock || ', Mínimo: ' || NEW.stock_minimo || ')'
    );
  END IF;
  
  -- Verificar si el stock se agotó
  IF NEW.stock = 0 AND OLD.stock > 0 THEN
    INSERT INTO inventory_alerts (
      product_id,
      seller_id,
      tipo_alerta,
      mensaje
    ) VALUES (
      NEW.id,
      NEW.seller_id,
      'stock_agotado',
      'El producto ' || NEW.nombre || ' se ha agotado'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Función para generar alertas automáticas de SKUs
CREATE OR REPLACE FUNCTION check_sku_inventory_alerts()
RETURNS TRIGGER AS $$
BEGIN
  -- Verificar si el stock está bajo el mínimo
  IF NEW.stock <= NEW.stock_minimo AND NEW.stock > 0 THEN
    INSERT INTO inventory_alerts (
      product_id,
      sku_id,
      seller_id,
      tipo_alerta,
      mensaje
    ) VALUES (
      NEW.product_id,
      NEW.id,
      (SELECT seller_id FROM products WHERE id = NEW.product_id),
      'stock_bajo',
      'El SKU ' || NEW.nombre || ' tiene stock bajo (Stock: ' || NEW.stock || ', Mínimo: ' || NEW.stock_minimo || ')'
    );
  END IF;
  
  -- Verificar si el stock se agotó
  IF NEW.stock = 0 AND OLD.stock > 0 THEN
    INSERT INTO inventory_alerts (
      product_id,
      sku_id,
      seller_id,
      tipo_alerta,
      mensaje
    ) VALUES (
      NEW.product_id,
      NEW.id,
      (SELECT seller_id FROM products WHERE id = NEW.product_id),
      'stock_agotado',
      'El SKU ' || NEW.nombre || ' se ha agotado'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Crear triggers
CREATE TRIGGER trigger_inventory_movement
  AFTER UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION register_inventory_movement();

CREATE TRIGGER trigger_sku_inventory_movement
  AFTER UPDATE ON product_skus
  FOR EACH ROW
  EXECUTE FUNCTION register_sku_inventory_movement();

CREATE TRIGGER trigger_inventory_alerts
  AFTER UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION check_inventory_alerts();

CREATE TRIGGER trigger_sku_inventory_alerts
  AFTER UPDATE ON product_skus
  FOR EACH ROW
  EXECUTE FUNCTION check_sku_inventory_alerts(); 