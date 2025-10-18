-- ============================================
-- FlorisData - Base de Datos
-- Sistema de Gestión para Floristerías
-- ============================================

CREATE DATABASE IF NOT EXISTS florisdata CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE florisdata;

-- ============================================
-- Tabla: roles
-- Descripción: Define los roles del sistema
-- ============================================
CREATE TABLE roles (
    roleid INT AUTO_INCREMENT PRIMARY KEY,
    rolename VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- Tabla: users
-- Descripción: Usuarios del sistema
-- ============================================
CREATE TABLE users (
    userid INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    fullname VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    roleid INT NOT NULL,
    state ENUM('Active', 'Inactive') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (roleid) REFERENCES roles(roleid)
) ENGINE=InnoDB;

-- ============================================
-- Tabla: providers
-- Descripción: Proveedores de productos
-- ============================================
CREATE TABLE providers (
    providerid INT AUTO_INCREMENT PRIMARY KEY,
    fullname VARCHAR(255) NOT NULL,
    phone VARCHAR(15),
    address TEXT,
    email VARCHAR(255),
    state ENUM('Active', 'Inactive') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- Tabla: products
-- Descripción: Catálogo de productos
-- ============================================
CREATE TABLE products (
    productid INT AUTO_INCREMENT PRIMARY KEY,
    productname VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    category ENUM('Flowers', 'Arrangements', 'Accessories') DEFAULT 'Flowers',
    state ENUM('Available', 'Unavailable') DEFAULT 'Available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- Tabla: product_images
-- Descripción: Imágenes asociadas a productos
-- ============================================
CREATE TABLE product_images (
    imageid INT AUTO_INCREMENT PRIMARY KEY,
    productid INT NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (productid) REFERENCES products(productid) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================
-- Tabla: florist_locations
-- Descripción: Sedes/Floristerías físicas
-- ============================================
CREATE TABLE florist_locations (
    locationid INT AUTO_INCREMENT PRIMARY KEY,
    location_name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    phone VARCHAR(15),
    state ENUM('Active', 'Inactive') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- Tabla: inventory
-- Descripción: Inventario de productos por sede
-- ============================================
CREATE TABLE inventory (
    inventoryid INT AUTO_INCREMENT PRIMARY KEY,
    productid INT NOT NULL,
    locationid INT NOT NULL,
    providerid INT NOT NULL,
    quantity INT NOT NULL CHECK (quantity >= 0),
    min_stock INT DEFAULT 10,
    state ENUM('Active', 'Inactive') DEFAULT 'Active',
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (productid) REFERENCES products(productid),
    FOREIGN KEY (locationid) REFERENCES florist_locations(locationid),
    FOREIGN KEY (providerid) REFERENCES providers(providerid),
    UNIQUE KEY unique_product_location (productid, locationid)
) ENGINE=InnoDB;

-- ============================================
-- Tabla: customers
-- Descripción: Clientes de la floristería
-- ============================================
CREATE TABLE customers (
    customerid INT AUTO_INCREMENT PRIMARY KEY,
    fullname VARCHAR(255) NOT NULL,
    phone VARCHAR(15),
    email VARCHAR(255),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================
-- Tabla: sales
-- Descripción: Registro de ventas
-- ============================================
CREATE TABLE sales (
    saleid INT AUTO_INCREMENT PRIMARY KEY,
    customerid INT,
    userid INT NOT NULL,
    locationid INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount >= 0),
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (customerid) REFERENCES customers(customerid),
    FOREIGN KEY (userid) REFERENCES users(userid),
    FOREIGN KEY (locationid) REFERENCES florist_locations(locationid)
) ENGINE=InnoDB;

-- ============================================
-- Tabla: sale_details
-- Descripción: Detalle de productos vendidos
-- ============================================
CREATE TABLE sale_details (
    detailid INT AUTO_INCREMENT PRIMARY KEY,
    saleid INT NOT NULL,
    productid INT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price >= 0),
    subtotal DECIMAL(10, 2) NOT NULL CHECK (subtotal >= 0),
    FOREIGN KEY (saleid) REFERENCES sales(saleid) ON DELETE CASCADE,
    FOREIGN KEY (productid) REFERENCES products(productid)
) ENGINE=InnoDB;

-- ============================================
-- Tabla: custom_orders
-- Descripción: Pedidos personalizados
-- ============================================
CREATE TABLE custom_orders (
    orderid INT AUTO_INCREMENT PRIMARY KEY,
    customerid INT NOT NULL,
    userid INT NOT NULL,
    locationid INT NOT NULL,
    description TEXT NOT NULL,
    appointment_date DATETIME NOT NULL,
    status ENUM('Pending', 'In Progress', 'Completed', 'Cancelled') DEFAULT 'Pending',
    estimated_price DECIMAL(10, 2),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customerid) REFERENCES customers(customerid),
    FOREIGN KEY (userid) REFERENCES users(userid),
    FOREIGN KEY (locationid) REFERENCES florist_locations(locationid)
) ENGINE=InnoDB;

-- ============================================
-- Tabla: custom_order_products
-- Descripción: Productos solicitados en pedidos personalizados
-- ============================================
CREATE TABLE custom_order_products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    orderid INT NOT NULL,
    productid INT,
    product_description TEXT,
    quantity INT CHECK (quantity > 0),
    FOREIGN KEY (orderid) REFERENCES custom_orders(orderid) ON DELETE CASCADE,
    FOREIGN KEY (productid) REFERENCES products(productid)
) ENGINE=InnoDB;

-- ============================================
-- Tabla: alerts
-- Descripción: Alertas del sistema
-- ============================================
CREATE TABLE alerts (
    alertid INT AUTO_INCREMENT PRIMARY KEY,
    alert_type ENUM('Low Stock', 'Appointment Reminder', 'System') NOT NULL,
    message TEXT NOT NULL,
    related_id INT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_alert_type (alert_type),
    INDEX idx_is_read (is_read)
) ENGINE=InnoDB;

-- ============================================
-- Tabla: audit_log
-- Descripción: Registro de auditoría
-- ============================================
CREATE TABLE audit_log (
    logid INT AUTO_INCREMENT PRIMARY KEY,
    userid INT,
    action VARCHAR(255) NOT NULL,
    table_name VARCHAR(100),
    record_id INT,
    old_value TEXT,
    new_value TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userid) REFERENCES users(userid)
) ENGINE=InnoDB;

-- ============================================
-- Datos Iniciales
-- ============================================

-- Insertar roles predeterminados
INSERT INTO roles (rolename, description) VALUES
('Administrator', 'Acceso completo al sistema'),
('Owner', 'Supervisión y autorización de cambios'),
('Employee', 'Operaciones básicas de venta y atención');

-- Insertar usuario administrador por defecto
-- Contraseña: admin123 (debe cambiarse en producción)
INSERT INTO users (username, password_hash, fullname, email, roleid, state) VALUES
('admin', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYzpLhJ5qLa', 'Administrador Sistema', 'admin@florisdata.com', 1, 'Active');

-- Insertar una sede por defecto
INSERT INTO florist_locations (location_name, address, phone) VALUES
('Sede Principal', 'Calle Principal #123', '3001234567');

-- ============================================
-- Índices para optimización
-- ============================================
CREATE INDEX idx_inventory_product ON inventory(productid);
CREATE INDEX idx_inventory_location ON inventory(locationid);
CREATE INDEX idx_sales_date ON sales(sale_date);
CREATE INDEX idx_custom_orders_date ON custom_orders(appointment_date);
CREATE INDEX idx_custom_orders_status ON custom_orders(status);