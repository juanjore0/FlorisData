-- ============================================
-- FlorisData - Datos de Prueba (seed_data.sql)
-- ============================================
USE florisdata;

-- ============================================
-- ROLES (ya incluidos en schema.sql)
-- ============================================
-- Se asume que ya existen:
-- 1 - Administrator
-- 2 - Owner
-- 3 - Employee

-- ============================================
-- USUARIOS
-- ============================================
-- Contraseñas (todas son: password123)
-- Hash generado con bcrypt: $2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYzpLhJ5qLa

INSERT INTO users (username, password_hash, fullname, email, roleid, state) VALUES
('admin', 'password123', 'Juan Administrador', 'admin@florisdata.com', 1, 'Active'),
('owner1', 'password123', 'María Propietaria', 'maria@florisdata.com', 2, 'Active'),
('emp_carlos', 'password123', 'Carlos Vendedor', 'carlos@florisdata.com', 3, 'Active'),
('emp_laura', 'password123', 'Laura Asistente', 'laura@florisdata.com', 3, 'Active'),
('emp_sofia', 'password123', 'Sofía Flores', 'sofia@florisdata.com', 3, 'Active');

-- ============================================
-- PROVEEDORES
-- ============================================
INSERT INTO providers (fullname, phone, address, email, state) VALUES
('Flores del Campo S.A.S', '3201234567', 'Calle 45 #23-12, Pereira', 'ventas@floresdelcampo.com', 'Active'),
('Jardines Tropicales Ltda', '3159876543', 'Carrera 10 #15-30, Dosquebradas', 'contacto@jardinestropicales.com', 'Active'),
('Vivero El Paraíso', '3124567890', 'Vereda La Florida, Pereira', 'info@viveroparaiso.com', 'Active'),
('Distribuidora Pétalos', '3187654321', 'Av. 30 de Agosto #50-20, Pereira', 'pedidos@petalos.com', 'Active'),
('Importadora Flores Exóticas', '3145678901', 'Km 5 Vía Armenia, La Virginia', 'ventas@floresexoticas.com', 'Active'),
('Accesorios Florales M&M', '3198765432', 'Centro Comercial Victoria, Local 205', 'mm@accesorios.com', 'Inactive');

-- ============================================
-- SEDES/FLORISTERÍAS
-- ============================================
INSERT INTO florist_locations (location_name, address, phone, state) VALUES
('Sede Principal Centro', 'Carrera 7 #18-45, Centro, Pereira', '3001234567', 'Active'),
('Sede Centro Comercial Bolívar', 'CC Bolívar Plaza, Local 1-25, Pereira', '3009876543', 'Active'),
('Sede Dosquebradas', 'Calle 50 #14-30, Dosquebradas', '3007654321', 'Active'),
('Sede Cuba (Temporalmente Cerrada)', 'Av. Cuba #25-10, Pereira', '3006543210', 'Inactive');

-- ============================================
-- PRODUCTOS
-- ============================================
INSERT INTO products (productname, description, price, category, state) VALUES
-- Flores individuales
('Rosa Roja', 'Rosa roja fresca importada de alta calidad', 3500.00, 'Flowers', 'Available'),
('Rosa Blanca', 'Rosa blanca pura para eventos especiales', 3500.00, 'Flowers', 'Available'),
('Rosa Amarilla', 'Rosa amarilla símbolo de amistad', 3000.00, 'Flowers', 'Available'),
('Girasol', 'Girasol grande y fresco', 4500.00, 'Flowers', 'Available'),
('Lirio Blanco', 'Lirio blanco elegante', 5500.00, 'Flowers', 'Available'),
('Clavel Rosado', 'Clavel rosado delicado', 2500.00, 'Flowers', 'Available'),
('Orquídea Morada', 'Orquídea exótica de alta gama', 15000.00, 'Flowers', 'Available'),
('Tulipán Rojo', 'Tulipán rojo holandés', 4000.00, 'Flowers', 'Available'),
('Margarita Blanca', 'Margarita fresca del campo', 2000.00, 'Flowers', 'Available'),
('Astromelia Mix', 'Astromelias en colores variados', 3500.00, 'Flowers', 'Available'),

-- Arreglos florales
('Ramo 12 Rosas Rojas', 'Arreglo clásico con 12 rosas rojas y follaje', 55000.00, 'Arrangements', 'Available'),
('Ramo 24 Rosas Mixtas', 'Arreglo grande con 24 rosas en colores variados', 95000.00, 'Arrangements', 'Available'),
('Bouquet Campestre', 'Mezcla de flores silvestres y girasoles', 45000.00, 'Arrangements', 'Available'),
('Arreglo Elegante Lirios', 'Arreglo sofisticado con lirios blancos', 75000.00, 'Arrangements', 'Available'),
('Caja de Rosas Premium', 'Caja elegante con 20 rosas y chocolates', 120000.00, 'Arrangements', 'Available'),
('Ramo Pastel', 'Flores en tonos suaves ideal para bebés', 50000.00, 'Arrangements', 'Available'),
('Centro de Mesa Primaveral', 'Centro de mesa con flores de temporada', 65000.00, 'Arrangements', 'Available'),
('Arreglo Condolencias', 'Arreglo sobrio para expresar condolencias', 80000.00, 'Arrangements', 'Available'),
('Bouquet Novia Clásico', 'Ramo de novia estilo clásico', 150000.00, 'Arrangements', 'Available'),
('Arreglo Aniversario', 'Diseño especial para aniversarios', 90000.00, 'Arrangements', 'Available'),

-- Accesorios
('Florero Cristal Mediano', 'Florero de cristal transparente 25cm', 25000.00, 'Accessories', 'Available'),
('Florero Cerámica Grande', 'Florero de cerámica decorado 35cm', 35000.00, 'Accessories', 'Available'),
('Caja Regalo Roja Grande', 'Caja de regalo roja con lazo 40x30cm', 15000.00, 'Accessories', 'Available'),
('Caja Regalo Negra Premium', 'Caja de regalo premium 30x30cm', 18000.00, 'Accessories', 'Available'),
('Papel Celofán Transparente', 'Rollo de celofán para envolver flores', 8000.00, 'Accessories', 'Available'),
('Moño Satinado Grande', 'Moño decorativo satinado colores variados', 5000.00, 'Accessories', 'Available'),
('Tarjeta Felicitación', 'Tarjeta para dedicatorias', 2000.00, 'Accessories', 'Available'),
('Espuma Floral', 'Espuma para arreglos florales', 6000.00, 'Accessories', 'Available'),
('Cinta Decorativa Dorada', 'Rollo de cinta dorada 5m', 4000.00, 'Accessories', 'Available'),
('Globo Corazón Helio', 'Globo de helio en forma de corazón', 12000.00, 'Accessories', 'Available');

-- ============================================
-- IMÁGENES DE PRODUCTOS
-- ============================================
INSERT INTO product_images (productid, image_url, is_primary) VALUES
-- Rosas
(1, '/images/products/rosa-roja-1.jpg', TRUE),
(1, '/images/products/rosa-roja-2.jpg', FALSE),
(2, '/images/products/rosa-blanca-1.jpg', TRUE),
(3, '/images/products/rosa-amarilla-1.jpg', TRUE),
-- Girasol
(4, '/images/products/girasol-1.jpg', TRUE),
(4, '/images/products/girasol-2.jpg', FALSE),
-- Arreglos
(11, '/images/products/ramo-12-rosas-1.jpg', TRUE),
(11, '/images/products/ramo-12-rosas-2.jpg', FALSE),
(12, '/images/products/ramo-24-mixtas-1.jpg', TRUE),
(15, '/images/products/caja-premium-1.jpg', TRUE),
(15, '/images/products/caja-premium-2.jpg', FALSE);

-- ============================================
-- INVENTARIO
-- ============================================
INSERT INTO inventory (productid, locationid, providerid, quantity, min_stock, state) VALUES
-- Sede Principal Centro
(1, 1, 1, 150, 50, 'Active'),   -- Rosas Rojas
(2, 1, 1, 100, 40, 'Active'),   -- Rosas Blancas
(3, 1, 1, 80, 30, 'Active'),    -- Rosas Amarillas
(4, 1, 2, 60, 25, 'Active'),    -- Girasoles
(5, 1, 2, 45, 20, 'Active'),    -- Lirios
(6, 1, 1, 120, 40, 'Active'),   -- Claveles
(7, 1, 5, 25, 10, 'Active'),    -- Orquídeas
(8, 1, 5, 30, 15, 'Active'),    -- Tulipanes
(9, 1, 2, 90, 35, 'Active'),    -- Margaritas
(10, 1, 1, 75, 30, 'Active'),   -- Astromelias
-- Arreglos Sede Principal
(11, 1, 1, 20, 5, 'Active'),    -- Ramo 12 Rosas
(12, 1, 1, 15, 5, 'Active'),    -- Ramo 24 Rosas
(13, 1, 2, 18, 8, 'Active'),    -- Bouquet Campestre
(14, 1, 2, 12, 5, 'Active'),    -- Arreglo Lirios
(15, 1, 1, 8, 3, 'Active'),     -- Caja Premium
-- Accesorios Sede Principal
(21, 1, 4, 35, 10, 'Active'),   -- Florero Cristal
(22, 1, 4, 25, 8, 'Active'),    -- Florero Cerámica
(23, 1, 4, 50, 20, 'Active'),   -- Caja Regalo Roja
(24, 1, 4, 30, 15, 'Active'),   -- Caja Regalo Negra
(25, 1, 4, 100, 30, 'Active'),  -- Celofán
(26, 1, 4, 200, 50, 'Active'),  -- Moños
(27, 1, 4, 500, 100, 'Active'), -- Tarjetas
(28, 1, 3, 45, 15, 'Active'),   -- Espuma Floral

-- Sede Centro Comercial Bolívar
(1, 2, 1, 100, 50, 'Active'),   -- Rosas Rojas
(2, 2, 1, 80, 40, 'Active'),    -- Rosas Blancas
(4, 2, 2, 40, 25, 'Active'),    -- Girasoles
(11, 2, 1, 15, 5, 'Active'),    -- Ramo 12 Rosas
(12, 2, 1, 10, 5, 'Active'),    -- Ramo 24 Rosas
(23, 2, 4, 30, 20, 'Active'),   -- Caja Regalo Roja
(25, 2, 4, 50, 30, 'Active'),   -- Celofán

-- Sede Dosquebradas
(1, 3, 1, 80, 50, 'Active'),    -- Rosas Rojas
(2, 3, 1, 60, 40, 'Active'),    -- Rosas Blancas
(3, 3, 1, 50, 30, 'Active'),    -- Rosas Amarillas
(4, 3, 2, 35, 25, 'Active'),    -- Girasoles
(11, 3, 1, 12, 5, 'Active'),    -- Ramo 12 Rosas
(13, 3, 2, 10, 8, 'Active'),    -- Bouquet Campestre

-- Productos con stock bajo (para alertas)
(7, 2, 5, 5, 10, 'Active'),     -- Orquídeas - BAJO STOCK
(15, 2, 1, 2, 3, 'Active'),     -- Caja Premium - BAJO STOCK
(21, 3, 4, 8, 10, 'Active');    -- Florero Cristal - BAJO STOCK

-- ============================================
-- CLIENTES
-- ============================================
INSERT INTO customers (fullname, phone, email, address) VALUES
('Ana María Rodríguez', '3101234567', 'ana.rodriguez@email.com', 'Carrera 15 #25-30, Pereira'),
('Carlos Andrés López', '3159876543', 'carlos.lopez@email.com', 'Calle 20 #10-15, Dosquebradas'),
('María Fernanda Gómez', '3124567890', 'mafe.gomez@email.com', 'Av. Circunvalar #45-20, Pereira'),
('Juan Pablo Martínez', '3187654321', 'juan.martinez@email.com', 'Carrera 8 #12-40, Pereira'),
('Laura Valentina Sánchez', '3145678901', 'laura.sanchez@email.com', 'Calle 35 #18-25, Dosquebradas'),
('Andrés Felipe Torres', '3198765432', 'andres.torres@email.com', 'Carrera 12 #30-15, Pereira'),
('Diana Carolina Ramírez', '3112345678', 'diana.ramirez@email.com', 'Calle 40 #22-10, Pereira'),
('Santiago Vargas', '3167890123', 'santiago.vargas@email.com', 'Av. 30 de Agosto #15-30, Pereira'),
('Valentina Pérez', '3134567890', 'valentina.perez@email.com', 'Carrera 5 #8-20, Dosquebradas'),
('Ricardo Morales', '3176543210', 'ricardo.morales@email.com', 'Calle 18 #14-35, Pereira'),
('Camila Herrera', '3189012345', 'camila.herrera@email.com', 'Carrera 20 #25-40, Pereira'),
('Daniel Ospina', '3123456789', 'daniel.ospina@email.com', 'Calle 50 #30-15, Dosquebradas');

-- ============================================
-- VENTAS
-- ============================================
INSERT INTO sales (customerid, userid, locationid, total_amount, sale_date, notes) VALUES
-- Ventas recientes (últimos 30 días)
(1, 3, 1, 55000.00, '2025-10-01 10:30:00', 'Aniversario de bodas'),
(2, 3, 1, 85000.00, '2025-10-01 14:45:00', 'Cumpleaños'),
(3, 4, 2, 120000.00, '2025-10-02 09:15:00', 'Compromiso'),
(4, 5, 3, 45000.00, '2025-10-02 16:20:00', NULL),
(5, 3, 1, 150000.00, '2025-10-03 11:00:00', 'Boda - Ramo de novia'),
(6, 4, 2, 75000.00, '2025-10-03 15:30:00', 'Aniversario'),
(7, 5, 3, 55000.00, '2025-10-04 10:45:00', 'San Valentín adelantado'),
(1, 3, 1, 90000.00, '2025-10-04 13:20:00', 'Regalo corporativo'),
(8, 3, 1, 65000.00, '2025-10-05 12:00:00', NULL),
(9, 4, 2, 55000.00, '2025-10-05 17:10:00', 'Día de la madre'),
(10, 5, 3, 80000.00, '2025-10-06 09:30:00', 'Condolencias'),
(11, 3, 1, 95000.00, '2025-10-06 14:00:00', 'Cumpleaños 50 años'),
(2, 4, 2, 45000.00, '2025-10-07 10:15:00', NULL),
(12, 5, 3, 120000.00, '2025-10-07 11:45:00', 'Aniversario empresa');

-- ============================================
-- DETALLES DE VENTAS
-- ============================================
INSERT INTO sale_details (saleid, productid, quantity, unit_price, subtotal) VALUES
-- Venta 1: Ramo 12 Rosas
(1, 11, 1, 55000.00, 55000.00),

-- Venta 2: Arreglo + Globo
(2, 13, 1, 45000.00, 45000.00),
(2, 30, 2, 12000.00, 24000.00),
(2, 27, 2, 2000.00, 4000.00),
(2, 26, 2, 5000.00, 10000.00),

-- Venta 3: Caja Premium
(3, 15, 1, 120000.00, 120000.00),

-- Venta 4: Bouquet Campestre
(4, 13, 1, 45000.00, 45000.00),

-- Venta 5: Ramo de Novia
(5, 19, 1, 150000.00, 150000.00),

-- Venta 6: Arreglo Lirios + Florero
(6, 14, 1, 75000.00, 75000.00),

-- Venta 7: Ramo 12 Rosas
(7, 11, 1, 55000.00, 55000.00),

-- Venta 8: Arreglo Aniversario
(8, 20, 1, 90000.00, 90000.00),

-- Venta 9: Centro de Mesa
(9, 17, 1, 65000.00, 65000.00),

-- Venta 10: Ramo 12 Rosas
(10, 11, 1, 55000.00, 55000.00),

-- Venta 11: Arreglo Condolencias
(11, 18, 1, 80000.00, 80000.00),

-- Venta 12: Ramo 24 Rosas
(12, 12, 1, 95000.00, 95000.00),

-- Venta 13: Bouquet Campestre
(13, 13, 1, 45000.00, 45000.00),

-- Venta 14: Caja Premium
(14, 15, 1, 120000.00, 120000.00);

-- ============================================
-- PEDIDOS PERSONALIZADOS
-- ============================================
INSERT INTO custom_orders (customerid, userid, locationid, description, appointment_date, status, estimated_price, notes) VALUES
(3, 3, 1, 'Arreglo especial para boda con rosas blancas y lirios, estilo romántico', '2025-10-15 15:00:00', 'Pending', 250000.00, 'Cliente quiere ver muestra antes'),
(5, 4, 2, 'Ramo de novia con orquídeas moradas y rosas rosadas', '2025-10-20 10:00:00', 'In Progress', 180000.00, 'Boda el 25 de octubre'),
(7, 5, 3, 'Centro de mesa corporativo con girasoles y follaje verde', '2025-10-12 14:30:00', 'Pending', 85000.00, 'Evento empresarial'),
(9, 3, 1, 'Bouquet vintage con flores secas y rosas antiguas', '2025-10-18 11:00:00', 'Pending', 120000.00, NULL),
(11, 4, 2, 'Arreglo fúnebre elegante con flores blancas', '2025-10-10 09:00:00', 'Completed', 95000.00, 'Entregado a tiempo'),
(12, 5, 3, 'Caja de rosas rojas con chocolates importados', '2025-10-14 16:00:00', 'In Progress', 150000.00, 'Aniversario especial');

-- ============================================
-- PRODUCTOS PARA PEDIDOS PERSONALIZADOS
-- ============================================
INSERT INTO custom_order_products (orderid, productid, product_description, quantity) VALUES
-- Pedido 1: Arreglo de boda
(1, 2, 'Rosas blancas premium', 30),
(1, 5, 'Lirios blancos', 15),
(1, NULL, 'Follaje fino importado', NULL),

-- Pedido 2: Ramo de novia
(2, 7, 'Orquídeas moradas', 10),
(2, 1, 'Rosas rosadas', 20),

-- Pedido 3: Centro corporativo
(3, 4, 'Girasoles grandes', 12),
(3, NULL, 'Follaje verde tropical', NULL),

-- Pedido 4: Bouquet vintage
(4, 1, 'Rosas rojas envejecidas', 15),
(4, NULL, 'Flores secas decorativas', NULL),

-- Pedido 5: Arreglo fúnebre
(5, 2, 'Rosas blancas', 25),
(5, 5, 'Lirios blancos', 10),

-- Pedido 6: Caja rosas
(6, 1, 'Rosas rojas importadas', 24),
(6, NULL, 'Chocolates Ferrero Rocher x 16', NULL);

-- ============================================
-- ALERTAS
-- ============================================
INSERT INTO alerts (alert_type, message, related_id, is_read) VALUES
-- Alertas de stock bajo
('Low Stock', 'Stock bajo: Orquídea Morada en Sede Centro Comercial Bolívar (5 unidades)', 7, FALSE),
('Low Stock', 'Stock bajo: Caja de Rosas Premium en Sede Centro Comercial Bolívar (2 unidades)', 15, FALSE),
('Low Stock', 'Stock bajo: Florero Cristal Mediano en Sede Dosquebradas (8 unidades)', 21, FALSE),

-- Recordatorios de citas próximas
('Appointment Reminder', 'Recordatorio: Cita personalización arreglo fúnebre - 10 Oct 09:00 AM - Diana Carolina Ramírez', 5, TRUE),
('Appointment Reminder', 'Recordatorio: Cita centro de mesa corporativo - 12 Oct 02:30 PM - Valentina Pérez', 3, FALSE),
('Appointment Reminder', 'Recordatorio: Cita caja de rosas especial - 14 Oct 04:00 PM - Daniel Ospina', 6, FALSE),
('Appointment Reminder', 'Recordatorio: Cita arreglo de boda - 15 Oct 03:00 PM - María Fernanda Gómez', 1, FALSE),
('Appointment Reminder', 'Recordatorio: Cita bouquet vintage - 18 Oct 11:00 AM - Camila Herrera', 4, FALSE),
('Appointment Reminder', 'Recordatorio: Cita ramo de novia - 20 Oct 10:00 AM - Laura Valentina Sánchez', 2, FALSE),

-- Alertas del sistema
('System', 'Backup de base de datos completado exitosamente', NULL, TRUE),
('System', 'Actualización de inventario programada para mañana', NULL, FALSE);

-- ============================================
-- REGISTRO DE AUDITORÍA (ejemplos)
-- ============================================
INSERT INTO audit_log (userid, action, table_name, record_id, old_value, new_value) VALUES
(1, 'INSERT', 'users', 3, NULL, 'Usuario emp_carlos creado'),
(1, 'INSERT', 'users', 4, NULL, 'Usuario emp_laura creado'),
(2, 'UPDATE', 'inventory', 1, 'quantity: 200', 'quantity: 150'),
(3, 'INSERT', 'sales', 1, NULL, 'Venta registrada por $55,000'),
(3, 'UPDATE', 'inventory', 11, 'quantity: 21', 'quantity: 20'),
(4, 'INSERT', 'custom_orders', 1, NULL, 'Pedido personalizado creado'),
(1, 'UPDATE', 'providers', 6, 'state: Active', 'state: Inactive'),
(5, 'INSERT', 'sales', 4, NULL, 'Venta registrada por $45,000');

-- ============================================
-- VERIFICACIÓN DE DATOS
-- ============================================
-- Descomentar las siguientes líneas para verificar los datos insertados:

-- SELECT COUNT(*) as total_users FROM users;
-- SELECT COUNT(*) as total_providers FROM providers;
-- SELECT COUNT(*) as total_products FROM products;
-- SELECT COUNT(*) as total_inventory FROM inventory;
-- SELECT COUNT(*) as total_customers FROM customers;
-- SELECT COUNT(*) as total_sales FROM sales;
-- SELECT COUNT(*) as total_custom_orders FROM custom_orders;
-- SELECT COUNT(*) as total_alerts FROM alerts;

-- Ver productos con stock bajo
-- SELECT p.productname, i.quantity, i.min_stock, fl.location_name
-- FROM inventory i
-- JOIN products p ON i.productid = p.productid
-- JOIN florist_locations fl ON i.locationid = fl.locationid
-- WHERE i.quantity < i.min_stock;

-- Ver ventas del día
-- SELECT s.saleid, c.fullname, u.fullname as vendedor, s.total_amount, s.sale_date
-- FROM sales s
-- JOIN customers c ON s.customerid = c.customerid
-- JOIN users u ON s.userid = u.userid
-- WHERE DATE(s.sale_date) = CURDATE();