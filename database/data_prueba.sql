USE florisdata;

-- Insertar roles
INSERT INTO roles (nombre_rol, descripcion) VALUES
('Administrador', 'Acceso completo al sistema'),
('Propietario', 'Gestión de negocio y reportes'),
('Empleado', 'Ventas y atención al cliente');

-- Insertar usuarios (contraseñas hasheadas)
-- admin: 123
-- propietario: password123
-- empleado: emp123
INSERT INTO usuarios (nombre_usuario, contrasena, nombre_completo, correo, id_rol) VALUES
('admin', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrador Sistema', 'admin@florisdata.com', 1),
('propietario', '$2b$10$EQgWZFI7.mKHw4NzqXNmU.Lq4TKV2k0O6c7nMxKp8Y2QH5E6N7wdO', 'Maria García López', 'propietario@florisdata.com', 2),
('empleado_carlos', '$2b$10$Hp2tG9d3sT5qF8nRv1cE2O1X9YZ3mK4pL6wS8cN7vM5bA2hJ9uI0Q', 'Carlos Rodriguez Silva', 'carlos@florisdata.com', 3);

-- Insertar categorías
INSERT INTO categorias (nombre_categoria, descripcion) VALUES
('Flores', 'Flores frescas y naturales'),
('Arreglos', 'Arreglos florales y bouquets'),
('Accesorios', 'Jarrones, lazos y elementos decorativos'),
('Plantas', 'Plantas ornamentales y de interior');

-- Insertar productos
INSERT INTO productos (nombre_producto, descripcion, precio, id_categoria, stock_actual, stock_minimo) VALUES
('Rosas Rojas', 'Rosas rojas frescas, perfectas para ocasiones especiales', 25.00, 1, 50, 10),
('Arreglo Premium', 'Arreglo floral elegante con flores mixtas', 85.00, 2, 15, 3),
('Lirios Blancos', 'Lirios blancos simbolo de pureza y elegancia', 30.00, 1, 25, 5),
('Jarrón Cristal', 'Jarrón de cristal transparente para arreglos', 45.00, 3, 8, 2),
('Orquídeas', 'Orquídeas exóticas de alta calidad', 55.00, 1, 12, 3),
('Bouquet Romántico', 'Combinación perfecta para expresar amor', 65.00, 2, 10, 2),
('Plantas Suculentas', 'Plantas de fácil cuidado para interiores', 18.00, 4, 20, 5);

-- Insertar clientes
INSERT INTO clientes (nombre_completo, correo, telefono, direccion, tipo_cliente) VALUES
('Ana Martínez Pérez', 'ana.martinez@email.com', '555-0101', 'Av. Principal 123, Ciudad', 'Regular'),
('Empresa Eventos SA', 'eventos@empresa.com', '555-0102', 'Centro Comercial 456, Ciudad', 'Corporativo'),
('Luis Fernando Gómez', 'luis.gomez@email.com', '555-0103', 'Calle Flores 789, Ciudad', 'VIP'),
('Restaurant El Jardín', 'contacto@eljardin.com', '555-0104', 'Plaza Central 321, Ciudad', 'Corporativo');

-- Insertar sedes de ejemplo
INSERT INTO sedes (nombre_sede, direccion, telefono, estado) VALUES
('Sede Principal', 'Av. Principal 123', '555-0001', 'Activo'),
('Sede Centro', 'Calle Centro 456', '555-0002', 'Activo'),
('Sede Norte', 'Zona Norte 789', '555-0003', 'Activo');

-- Insertar proveedores de ejemplo
INSERT INTO proveedores (nombre_completo, empresa, telefono, correo, estado) VALUES
('FloraPro', 'FloraPro S.A.', '555-1001', 'contacto@florapro.com', 'Activo'),
('Arte Floral', 'Arte Floral Ltd.', '555-1002', 'ventas@artefloral.com', 'Activo'),
('Flores del Campo', 'Flores del Campo', '555-1003', 'info@floresdelcampo.com', 'Activo');

-- Insertar algunas ventas de ejemplo
INSERT INTO ventas (id_cliente, id_usuario, total, metodo_pago, estado, notas) VALUES
(1, 1, 110.00, 'Tarjeta', 'Completada', 'Entrega a domicilio'),
(2, 3, 255.00, 'Transferencia', 'Completada', 'Evento corporativo'),
(3, 1, 65.00, 'Efectivo', 'Completada', 'Aniversario');

-- Insertar detalles de ventas
INSERT INTO detalles_venta (id_venta, id_producto, cantidad, precio_unitario, subtotal) VALUES
(1, 1, 2, 25.00, 50.00),
(1, 5, 1, 55.00, 55.00),
(1, 3, 1, 30.00, 30.00),
(2, 2, 3, 85.00, 255.00),
(3, 6, 1, 65.00, 65.00);

-- Insertar pedidos
INSERT INTO pedidos (id_cliente, id_usuario, fecha_entrega, total, estado, notas) VALUES
(2, 1, '2025-10-25', 170.00, 'En_Proceso', 'Pedido especial para evento'),
(4, 3, '2025-10-23', 36.00, 'Pendiente', 'Decoración restaurant');

-- Insertar detalles de pedidos
INSERT INTO detalles_pedido (id_pedido, id_producto, cantidad, precio_unitario, subtotal) VALUES
(1, 2, 2, 85.00, 170.00),
(2, 7, 2, 18.00, 36.00);

-- Insertar movimientos de inventario
INSERT INTO inventario (id_producto, tipo_movimiento, cantidad, motivo, id_usuario) VALUES
(1, 'Entrada', 100, 'Compra inicial', 1),
(2, 'Entrada', 20, 'Compra inicial', 1),
(3, 'Entrada', 50, 'Compra inicial', 1),
(1, 'Salida', 2, 'Venta #1', 3),
(2, 'Salida', 3, 'Venta #2', 1);

-- Insertar alertas
INSERT INTO alertas (titulo, mensaje, tipo, prioridad, id_usuario) VALUES
('Stock Bajo', 'El producto "Jarrón Cristal" tiene stock bajo (8 unidades)', 'Stock_Bajo', 'Media', 1),
('Nueva Venta', 'Se ha registrado una nueva venta por $65.00', 'Venta', 'Baja', 1),
('Pedido Pendiente', 'El pedido #2 está pendiente de procesamiento', 'Pedido', 'Alta', 1);
