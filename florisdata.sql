-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: localhost:3307
-- Tiempo de generación: 30-10-2025 a las 23:13:40
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `florisdata`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `alertas`
--

CREATE TABLE `alertas` (
  `id_alerta` int(11) NOT NULL,
  `titulo` varchar(100) NOT NULL,
  `mensaje` text NOT NULL,
  `tipo` enum('Stock_Bajo','Venta','Pedido','Sistema') NOT NULL,
  `prioridad` enum('Baja','Media','Alta') DEFAULT 'Media',
  `estado` enum('No_Leida','Leida') DEFAULT 'No_Leida',
  `id_usuario` int(11) DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `alertas`
--

INSERT INTO `alertas` (`id_alerta`, `titulo`, `mensaje`, `tipo`, `prioridad`, `estado`, `id_usuario`, `fecha_creacion`) VALUES
(1, 'Stock Bajo', 'El producto \"Jarrón Cristal\" tiene stock bajo (8 unidades)', 'Stock_Bajo', 'Media', 'No_Leida', 1, '2025-10-22 17:00:03'),
(2, 'Nueva Venta', 'Se ha registrado una nueva venta por $65.00', 'Venta', 'Baja', 'No_Leida', 1, '2025-10-22 17:00:03'),
(3, 'Pedido Pendiente', 'El pedido #2 está pendiente de procesamiento', 'Pedido', 'Alta', 'No_Leida', 1, '2025-10-22 17:00:03');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `categorias`
--

CREATE TABLE `categorias` (
  `id_categoria` int(11) NOT NULL,
  `nombre_categoria` varchar(50) NOT NULL,
  `descripcion` text DEFAULT NULL,
  `estado` enum('Activo','Inactivo') DEFAULT 'Activo',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `categorias`
--

INSERT INTO `categorias` (`id_categoria`, `nombre_categoria`, `descripcion`, `estado`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(1, 'Flores', 'Flores frescas y naturales', 'Activo', '2025-10-22 17:00:03', '2025-10-22 17:00:03'),
(2, 'Arreglos', 'Arreglos florales y bouquets', 'Activo', '2025-10-22 17:00:03', '2025-10-22 17:00:03'),
(3, 'Accesorios', 'Jarrones, lazos y elementos decorativos', 'Activo', '2025-10-22 17:00:03', '2025-10-22 17:00:03'),
(4, 'Plantas', 'Plantas ornamentales y de interior', 'Activo', '2025-10-22 17:00:03', '2025-10-28 01:41:44'),
(5, 'Comestibles', 'Dulces o golosinas ', 'Activo', '2025-10-27 05:05:09', '2025-10-28 01:40:08');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `citas`
--

CREATE TABLE `citas` (
  `id_cita` int(11) NOT NULL,
  `id_cliente` int(11) NOT NULL,
  `id_sede` int(11) NOT NULL,
  `id_usuario` int(11) NOT NULL,
  `fecha_cita` date NOT NULL,
  `hora_cita` time NOT NULL,
  `tipo_cita` enum('Consulta','Evento','Personalizada','Seguimiento') DEFAULT 'Personalizada',
  `estado` enum('Programada','Completada','Cancelada','No_Asistio') DEFAULT 'Programada',
  `titulo` varchar(100) NOT NULL,
  `descripcion` text DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `fecha_cancelacion` timestamp NULL DEFAULT NULL,
  `motivo_cancelacion` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `citas`
--

INSERT INTO `citas` (`id_cita`, `id_cliente`, `id_sede`, `id_usuario`, `fecha_cita`, `hora_cita`, `tipo_cita`, `estado`, `titulo`, `descripcion`, `fecha_creacion`, `fecha_actualizacion`, `fecha_cancelacion`, `motivo_cancelacion`) VALUES
(1, 31403867, 2, 1, '2025-10-31', '05:00:00', 'Evento', 'Programada', 'DIseño ', '', '2025-10-26 02:52:42', '2025-10-26 19:26:07', NULL, NULL),
(2, 1, 1, 1, '2025-10-29', '10:00:00', 'Consulta', 'Programada', 'Consulta sobre arreglo floral para boda', 'Cliente interesado en arreglos florales para boda en diciembre. Necesita cotización de centros de mesa, bouquet de novia y decoración de iglesia.', '2025-10-26 02:59:40', '2025-10-28 01:32:07', NULL, NULL),
(3, 2, 1, 1, '2025-10-28', '11:30:00', 'Evento', 'Cancelada', 'Planificación evento corporativo', 'Reunión para planificar decoración floral para evento corporativo de fin de año. Requiere 20 arreglos de mesa y decoración de entrada.', '2025-10-26 02:59:40', '2025-10-26 03:06:59', '2025-10-26 03:06:59', 'evento cancelado'),
(4, 3, 2, 1, '2025-10-29', '09:00:00', 'Personalizada', 'Programada', 'Diseño de ramo personalizado', 'Cliente desea un ramo personalizado con rosas rojas y lirios blancos para aniversario. Presupuesto: $500-700 pesos.', '2025-10-26 02:59:40', '2025-10-28 01:31:46', NULL, NULL),
(5, 1, 2, 1, '2025-10-29', '14:00:00', 'Seguimiento', 'Cancelada', 'Seguimiento de pedido especial', 'Revisión de avances del pedido de flores exóticas importadas. Cliente confirma asistencia.', '2025-10-26 02:59:40', '2025-10-26 03:07:10', '2025-10-26 03:07:10', 'problemas economicos'),
(6, 4, 1, 1, '2025-10-30', '10:30:00', 'Consulta', 'Programada', 'Asesoría para arreglo de cumpleaños', 'Cliente busca ideas para arreglo de cumpleaños tema jardín. Presupuesto moderado.', '2025-10-26 02:59:40', '2025-10-26 02:59:40', NULL, NULL),
(7, 2, 3, 1, '2025-10-24', '15:00:00', 'Evento', 'Completada', 'Reunión preparación Baby Shower', 'Se definieron los arreglos florales para baby shower: centros de mesa en tonos pasteles y arco floral para fotos.', '2025-10-26 02:59:40', '2025-10-26 02:59:40', NULL, NULL),
(8, 2, 1, 1, '2025-10-23', '11:00:00', 'Personalizada', 'Completada', 'Selección de flores para bautizo', 'Cliente eligió margaritas blancas y rosas rosadas. Se entregó muestra física del arreglo propuesto.', '2025-10-26 02:59:40', '2025-10-26 02:59:40', NULL, NULL),
(9, 3, 2, 1, '2025-10-22', '16:30:00', 'Consulta', 'No_Asistio', 'Consulta decoración graduación', 'Cliente no se presentó a la cita programada.', '2025-10-26 02:59:40', '2025-10-26 02:59:40', NULL, NULL),
(10, 4, 1, 1, '2025-10-21', '09:30:00', 'Seguimiento', 'Cancelada', 'Revisión de contrato para boda', 'Cliente canceló la boda, por lo tanto se cancela seguimiento del contrato.', '2025-10-26 02:59:40', '2025-10-26 03:06:36', '2025-10-26 03:06:36', 'falta de tiempo'),
(11, 4, 2, 1, '2025-10-31', '13:00:00', 'Evento', 'Programada', 'Cotización Día de Muertos', 'Evento especial de Día de Muertos. Cliente requiere cempasúchil y arreglos tradicionales mexicanos.', '2025-10-26 02:59:40', '2025-10-26 02:59:40', NULL, NULL),
(12, 3, 3, 1, '2025-11-01', '10:00:00', 'Personalizada', 'Cancelada', 'Arreglo mensual empresarial', 'Reunión mensual para renovación de contrato de arreglos semanales para oficina corporativa.', '2025-10-26 02:59:40', '2025-10-26 22:25:03', '2025-10-26 22:25:03', 'Sin motivo especificado'),
(13, 1, 1, 1, '2025-11-02', '11:00:00', 'Seguimiento', 'Programada', 'Ajustes finales boda diciembre', 'Segunda reunión para afinar detalles del evento. Se mostrarán muestras físicas de los arreglos.', '2025-10-26 02:59:40', '2025-10-26 02:59:40', NULL, NULL),
(14, 1, 2, 1, '2025-11-03', '15:30:00', 'Consulta', 'Programada', 'Consulta plantas de interior', 'Cliente interesado en plantas ornamentales para decoración de restaurante. Requiere asesoría de mantenimiento.', '2025-10-26 02:59:40', '2025-10-26 02:59:40', NULL, NULL),
(15, 2, 3, 1, '2025-11-04', '09:00:00', 'Evento', 'Programada', 'Organización XV años', 'Planificación de decoración floral completa para fiesta de XV años. Tema: jardín encantado.', '2025-10-26 02:59:40', '2025-10-26 02:59:40', NULL, NULL),
(16, 3, 1, 1, '2025-10-26', '12:00:00', 'Personalizada', 'Completada', 'Ramo semanal suscripción', 'Primera entrega de suscripción mensual. Cliente elige flores de temporada para su hogar.', '2025-10-26 02:59:40', '2025-10-26 21:41:19', NULL, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `clientes`
--

CREATE TABLE `clientes` (
  `id_cliente` int(11) NOT NULL,
  `nombre_completo` varchar(100) NOT NULL,
  `correo` varchar(100) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `direccion` text DEFAULT NULL,
  `estado` enum('Activo','Inactivo') DEFAULT 'Activo',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `clientes`
--

INSERT INTO `clientes` (`id_cliente`, `nombre_completo`, `correo`, `telefono`, `direccion`, `estado`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(1, 'Ana Martínez Pérez', 'ana.martinez@email.com', '555-0101', 'Av. Principal 123, Ciudad', 'Activo', '2025-10-22 17:00:03', '2025-10-26 19:34:44'),
(2, 'Empresa Eventos SA', 'eventos@empresa.com', '555-0102', 'Centro Comercial 456, Ciudad', 'Activo', '2025-10-22 17:00:03', '2025-10-22 17:00:03'),
(3, 'Luis Fernando Gómez', 'luis.gomez@email.com', '555-0103', 'Calle Flores 789, Ciudad', 'Activo', '2025-10-22 17:00:03', '2025-10-22 17:00:03'),
(4, 'Restaurant El Jardín', 'contacto@eljardin.com', '555-0104', 'Plaza Central 321, Ciudad', 'Activo', '2025-10-22 17:00:03', '2025-10-22 17:00:03'),
(31403867, 'Ana Martínez Pérezzzz', 'ana.martinez@email.com', '555-0101', 'Av. Principal 123, Ciudad', 'Activo', '2025-10-25 19:41:23', '2025-10-29 00:01:01');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detalles_pedido`
--

CREATE TABLE `detalles_pedido` (
  `id_detalle` int(11) NOT NULL,
  `id_pedido` int(11) NOT NULL,
  `id_producto` int(11) NOT NULL,
  `cantidad` int(11) NOT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `detalles_pedido`
--

INSERT INTO `detalles_pedido` (`id_detalle`, `id_pedido`, `id_producto`, `cantidad`, `precio_unitario`, `subtotal`) VALUES
(4, 4, 5, 1, 55.00, 55.00),
(5, 4, 4, 10, 45.00, 450.00),
(6, 5, 1, 1, 25.00, 25.00),
(7, 6, 8, 1, 90.00, 90.00),
(8, 7, 8, 1, 90.00, 90.00),
(9, 8, 1, 10, 25.00, 250.00),
(10, 9, 8, 10, 90.00, 900.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detalles_venta`
--

CREATE TABLE `detalles_venta` (
  `id_detalle` int(11) NOT NULL,
  `id_venta` int(11) NOT NULL,
  `id_producto` int(11) NOT NULL,
  `cantidad` int(11) NOT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `detalles_venta`
--

INSERT INTO `detalles_venta` (`id_detalle`, `id_venta`, `id_producto`, `cantidad`, `precio_unitario`, `subtotal`) VALUES
(1, 1, 1, 2, 25.00, 50.00),
(2, 1, 5, 1, 55.00, 55.00),
(3, 1, 3, 1, 30.00, 30.00),
(4, 2, 2, 3, 85.00, 255.00),
(5, 3, 6, 1, 65.00, 65.00),
(6, 1, 1, 3, 150.00, 450.00),
(7, 2, 2, 2, 160.00, 320.00),
(8, 3, 1, 1, 150.00, 150.00),
(10, 8, 1, 10, 25.00, 250.00),
(11, 11, 1, 1, 25.00, 25.00),
(14, 14, 1, 1, 25.00, 25.00),
(15, 14, 3, 1, 30.00, 30.00),
(16, 16, 1, 1, 25.00, 25.00),
(17, 17, 1, 1, 25.00, 25.00),
(18, 18, 1, 10, 25.00, 250.00),
(19, 19, 1, 10, 25.00, 250.00),
(20, 20, 1, 10, 25.00, 250.00),
(21, 21, 1, 1, 25.00, 25.00),
(22, 22, 8, 1, 90.00, 90.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `historial_citas`
--

CREATE TABLE `historial_citas` (
  `id_historial` int(11) NOT NULL,
  `id_cita` int(11) NOT NULL,
  `estado_anterior` enum('Programada','Completada','Cancelada','No_Asistio') DEFAULT NULL,
  `estado_nuevo` enum('Programada','Completada','Cancelada','No_Asistio') DEFAULT NULL,
  `id_usuario` int(11) NOT NULL,
  `comentarios` text DEFAULT NULL,
  `fecha_cambio` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `historial_citas`
--

INSERT INTO `historial_citas` (`id_historial`, `id_cita`, `estado_anterior`, `estado_nuevo`, `id_usuario`, `comentarios`, `fecha_cambio`) VALUES
(1, 1, NULL, 'Programada', 1, 'Cita creada', '2025-10-26 02:52:42'),
(2, 3, '', '', 1, '', '2025-10-26 03:04:07'),
(3, 10, '', '', 1, 'no puedo asistir', '2025-10-26 03:04:26'),
(4, 10, '', '', 1, 'cancelacion de boda', '2025-10-26 03:04:39'),
(5, 10, '', 'Cancelada', 1, 'falta de tiempo', '2025-10-26 03:06:36'),
(6, 3, '', 'Cancelada', 1, 'evento cancelado', '2025-10-26 03:06:59'),
(7, 5, '', 'Cancelada', 1, 'problemas economicos', '2025-10-26 03:07:10'),
(8, 16, 'Programada', 'Completada', 1, '', '2025-10-26 21:41:19'),
(9, 12, 'Programada', 'Cancelada', 1, '', '2025-10-26 22:25:03');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `inventario`
--

CREATE TABLE `inventario` (
  `id_inventario` int(11) NOT NULL,
  `id_producto` int(11) NOT NULL,
  `id_sede` int(11) NOT NULL,
  `id_proveedor` int(11) DEFAULT NULL,
  `cantidad` int(11) NOT NULL DEFAULT 0,
  `stock_minimo` int(11) NOT NULL DEFAULT 10,
  `estado` enum('Activo','Inactivo') DEFAULT 'Activo',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `inventario`
--

INSERT INTO `inventario` (`id_inventario`, `id_producto`, `id_sede`, `id_proveedor`, `cantidad`, `stock_minimo`, `estado`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(18, 1, 1, 1, 645, 10, 'Activo', '2025-10-23 02:19:33', '2025-10-26 20:47:08'),
(77, 2, 1, 2, 5, 10, 'Activo', '2025-10-23 02:23:07', '2025-10-26 22:30:10'),
(78, 3, 1, 1, 79, 15, 'Activo', '2025-10-23 02:23:07', '2025-10-25 20:53:00'),
(79, 4, 1, 3, 20, 5, 'Activo', '2025-10-23 02:23:07', '2025-10-25 21:47:44'),
(80, 5, 1, 1, 69, 10, 'Activo', '2025-10-23 02:23:07', '2025-10-25 21:47:44'),
(81, 1, 2, 1, 110, 10, 'Activo', '2025-10-23 02:23:07', '2025-10-28 23:33:34'),
(82, 6, 2, 3, 90, 100, 'Activo', '2025-10-23 02:23:07', '2025-10-26 22:36:42'),
(83, 7, 2, 3, 75, 12, 'Activo', '2025-10-23 02:23:07', '2025-10-23 02:23:07'),
(85, 1, 3, 1, 69, 20, 'Activo', '2025-10-23 02:23:07', '2025-10-27 00:50:56'),
(86, 7, 3, 2, 15, 5, 'Activo', '2025-10-23 02:23:07', '2025-10-23 02:23:07'),
(88, 6, 3, 3, 100, 15, 'Activo', '2025-10-23 02:23:07', '2025-10-28 01:42:32'),
(97, 8, 4, NULL, 99, 10, 'Activo', '2025-10-28 23:34:06', '2025-10-29 00:08:25'),
(98, 8, 2, 2, 10, 10, 'Activo', '2025-10-28 23:34:43', '2025-10-28 23:34:43');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `movimientos_inventario`
--

CREATE TABLE `movimientos_inventario` (
  `id_movimiento` int(11) NOT NULL,
  `id_inventario` int(11) NOT NULL,
  `id_proveedor` int(11) DEFAULT NULL,
  `tipo_movimiento` enum('Entrada','Salida','Ajuste','Eliminación') NOT NULL,
  `cantidad` int(11) NOT NULL,
  `cantidad_anterior` int(11) NOT NULL,
  `cantidad_nueva` int(11) NOT NULL,
  `motivo` text DEFAULT NULL,
  `id_usuario` int(11) NOT NULL,
  `fecha_movimiento` timestamp NOT NULL DEFAULT current_timestamp(),
  `nombre_producto_snapshot` varchar(255) DEFAULT NULL,
  `nombre_sede_snapshot` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `movimientos_inventario`
--

INSERT INTO `movimientos_inventario` (`id_movimiento`, `id_inventario`, `id_proveedor`, `tipo_movimiento`, `cantidad`, `cantidad_anterior`, `cantidad_nueva`, `motivo`, `id_usuario`, `fecha_movimiento`, `nombre_producto_snapshot`, `nombre_sede_snapshot`) VALUES
(9, 80, 1, 'Entrada', 45, 25, 70, 'Entrada de mercancía', 1, '2025-10-25 19:48:38', NULL, NULL),
(10, 18, NULL, 'Entrada', 498, 150, 648, 'Entrada de mercancía', 1, '2025-10-25 19:49:24', NULL, NULL),
(12, 81, NULL, 'Salida', 10, 120, 110, 'Venta #8', 1, '2025-10-25 20:09:24', NULL, NULL),
(13, 81, NULL, 'Salida', 1, 110, 109, 'Venta #11', 1, '2025-10-25 20:28:39', NULL, NULL),
(16, 18, NULL, 'Salida', 1, 648, 647, 'Venta #14', 1, '2025-10-25 20:53:00', NULL, NULL),
(17, 78, NULL, 'Salida', 1, 80, 79, 'Venta #14', 1, '2025-10-25 20:53:00', NULL, NULL),
(18, 80, NULL, 'Salida', 1, 70, 69, 'Pedido #4 completado', 1, '2025-10-25 21:47:44', NULL, NULL),
(19, 79, NULL, 'Salida', 10, 30, 20, 'Pedido #4 completado', 1, '2025-10-25 21:47:44', NULL, NULL),
(35, 96, NULL, 'Entrada', 15, 0, 15, 'Entrada de mercancía', 1, '2025-10-26 20:45:08', NULL, NULL),
(36, 96, NULL, 'Ajuste', 10, 15, 10, 'Correcion de inventario', 1, '2025-10-26 20:45:22', NULL, NULL),
(37, 96, NULL, 'Eliminación', 10, 10, 0, 'Eliminación de Flor de loto de inventario', 1, '2025-10-26 20:45:28', 'Flor de loto', 'Sede Principal'),
(38, 18, NULL, 'Salida', 1, 647, 646, 'Venta #16', 1, '2025-10-26 20:46:19', NULL, NULL),
(39, 18, NULL, 'Salida', 1, 646, 645, 'Venta #17', 1, '2025-10-26 20:47:08', NULL, NULL),
(40, 85, NULL, 'Salida', 10, 100, 90, 'Venta #18', 1, '2025-10-26 20:56:41', NULL, NULL),
(41, 85, NULL, 'Salida', 10, 90, 80, 'Venta #19', 1, '2025-10-26 21:00:08', NULL, NULL),
(42, 85, NULL, 'Salida', 10, 80, 70, 'Venta #20', 1, '2025-10-26 21:16:48', NULL, NULL),
(43, 85, NULL, 'Entrada', 10, 70, 80, 'Cancelación de venta #20', 1, '2025-10-26 21:17:05', NULL, NULL),
(44, 85, NULL, 'Salida', 10, 80, 70, 'Pedido #8 completado', 1, '2025-10-26 21:36:51', 'Rosas Rojas', 'Sede Norte'),
(45, 77, NULL, 'Ajuste', 5, 45, 5, 'Correcion de inventario', 1, '2025-10-26 22:30:10', NULL, NULL),
(46, 85, NULL, 'Salida', 1, 70, 69, 'Venta #21', 3, '2025-10-27 00:50:56', NULL, NULL),
(47, 88, NULL, 'Ajuste', 100, 90, 100, 'Correcion de inventario', 3, '2025-10-28 01:42:32', NULL, NULL),
(48, 81, NULL, 'Entrada', 1, 109, 110, 'Entrada de mercancía', 1, '2025-10-28 23:33:34', NULL, NULL),
(49, 97, NULL, 'Entrada', 100, 0, 100, 'Entrada de mercancía', 1, '2025-10-28 23:34:06', NULL, NULL),
(50, 98, 2, 'Entrada', 10, 0, 10, 'Entrada de mercancía', 1, '2025-10-28 23:34:43', NULL, NULL),
(51, 97, NULL, 'Salida', 1, 100, 99, 'Venta #22', 1, '2025-10-29 00:08:25', NULL, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `pedidos`
--

CREATE TABLE `pedidos` (
  `id_pedido` int(11) NOT NULL,
  `id_cliente` int(11) DEFAULT NULL,
  `id_usuario` int(11) NOT NULL,
  `id_sede` int(11) DEFAULT NULL,
  `fecha_entrega` date DEFAULT NULL,
  `direccion_entrega` varchar(255) DEFAULT NULL,
  `estado` enum('Pendiente','En_Proceso','Completado','Cancelado') DEFAULT 'Pendiente',
  `total` decimal(10,2) NOT NULL,
  `notas` text DEFAULT NULL,
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `pedidos`
--

INSERT INTO `pedidos` (`id_pedido`, `id_cliente`, `id_usuario`, `id_sede`, `fecha_entrega`, `direccion_entrega`, `estado`, `total`, `notas`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(4, 31403867, 1, 1, '2025-10-26', NULL, 'Completado', 505.00, '', '2025-10-25 21:46:24', '2025-10-25 21:47:44'),
(5, 2, 1, 2, '2026-04-04', 'Av. Principal 123, Ciudad, rosa', 'Cancelado', 25.00, '', '2025-10-25 21:59:20', '2025-10-26 19:33:44'),
(6, 31403867, 1, 1, '2025-10-30', 'Av. Principal 123, Ciudad', 'Pendiente', 90.00, '', '2025-10-26 19:27:09', '2025-10-26 19:34:08'),
(7, 1, 1, 2, '2025-10-30', 'Cra 6 #26-89', 'Pendiente', 90.00, '', '2025-10-26 21:19:08', '2025-10-26 21:19:08'),
(8, 1, 1, 3, '2025-10-27', 'Av. Principal 123, Ciudad', 'Completado', 250.00, '', '2025-10-26 21:27:43', '2025-10-26 21:36:51'),
(9, 1, 1, 1, '2025-11-01', 'Pereira', 'Pendiente', 900.00, '', '2025-10-29 00:10:10', '2025-10-29 00:10:36');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `productos`
--

CREATE TABLE `productos` (
  `id_producto` int(11) NOT NULL,
  `nombre_producto` varchar(100) NOT NULL,
  `descripcion` text DEFAULT NULL,
  `precio` decimal(10,2) NOT NULL,
  `precio_compra` decimal(10,2) DEFAULT 0.00,
  `id_categoria` int(11) NOT NULL,
  `estado` enum('Disponible','No_Disponible') DEFAULT 'Disponible',
  `url_imagen` varchar(255) DEFAULT '',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `margen_ganancia` decimal(5,2) GENERATED ALWAYS AS (case when `precio_compra` > 0 then (`precio` - `precio_compra`) / `precio_compra` * 100 else 0 end) STORED
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `productos`
--

INSERT INTO `productos` (`id_producto`, `nombre_producto`, `descripcion`, `precio`, `precio_compra`, `id_categoria`, `estado`, `url_imagen`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(1, 'Rosas Rojas', 'Rosas rojas frescas, perfectas para ocasiones especiales', 25.00, 15.00, 1, 'Disponible', 'http://localhost:5000/api/images/c56efbd9-73c8-44ae-9b40-e53b0ea80de1.jpg', '2025-10-22 17:00:03', '2025-10-29 01:03:13'),
(2, 'Arreglo Premium', 'Arreglo floral elegante con flores mixtas', 90.00, 54.00, 2, 'Disponible', 'http://localhost:5000/api/images/37f4e841-5dee-43d8-9b22-754949698947.jpg', '2025-10-22 17:00:03', '2025-10-29 01:03:13'),
(3, 'Lirios Blancos', 'Lirios blancos simbolo de pureza y elegancia', 30.00, 18.00, 1, 'Disponible', 'http://localhost:5000/api/images/a6549a06-c46e-4dcf-82ef-9d25543192b1.webp', '2025-10-22 17:00:03', '2025-10-29 01:03:13'),
(4, 'Jarrón Cristal', 'Jarrón de cristal transparente para arreglos', 45.00, 27.00, 3, 'Disponible', '', '2025-10-22 17:00:03', '2025-10-29 01:03:13'),
(5, 'Girasol', 'Orquídeas exóticas de alta calidad', 55.00, 33.00, 1, 'Disponible', 'http://localhost:5000/api/images/21fde8ea-9101-450a-b2ac-00b7d9bce94b.jpg', '2025-10-22 17:00:03', '2025-10-29 01:03:13'),
(6, 'Bouquet Romántico', 'Combinación perfecta para expresar amor', 65.00, 39.00, 2, 'Disponible', '', '2025-10-22 17:00:03', '2025-10-29 01:03:13'),
(7, 'Plantas Suculentas', 'Plantas de fácil cuidado para interiores', 18.00, 10.80, 4, 'Disponible', '', '2025-10-22 17:00:03', '2025-10-29 01:03:13'),
(8, 'Lycoris radiata ', '', 90.00, 54.00, 1, 'Disponible', 'http://localhost:5000/api/images/d65e179a-0b24-4f69-872a-cb6c32c2977e.gif', '2025-10-26 19:22:24', '2025-10-29 01:03:13'),
(10, 'producto_prueba', '', 111.00, 66.60, 3, 'No_Disponible', '', '2025-10-28 23:59:44', '2025-10-29 01:12:50');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `proveedores`
--

CREATE TABLE `proveedores` (
  `id_proveedor` int(11) NOT NULL,
  `nombre_completo` varchar(100) NOT NULL,
  `empresa` varchar(100) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `correo` varchar(100) DEFAULT NULL,
  `direccion` varchar(255) DEFAULT NULL,
  `estado` enum('Activo','Inactivo') DEFAULT 'Activo',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `proveedores`
--

INSERT INTO `proveedores` (`id_proveedor`, `nombre_completo`, `empresa`, `telefono`, `correo`, `direccion`, `estado`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(1, 'FloraPro', 'FloraPro S.A.', '555-1001', 'contacto@florapro.com', NULL, 'Activo', '2025-10-23 02:05:43', '2025-10-23 02:05:43'),
(2, 'Arte Floral', 'Arte Floral Ltd.', '555-10022', 'ventas@artefloral.com', 'Av. Principal 123, Ciudad', 'Activo', '2025-10-23 02:05:43', '2025-10-28 01:00:34'),
(3, 'Flores del Campo', 'Flores del Campo', '555-1003', 'info@floresdelcampo.com', NULL, 'Activo', '2025-10-23 02:05:43', '2025-10-23 02:05:43');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `roles`
--

CREATE TABLE `roles` (
  `id_rol` int(11) NOT NULL,
  `nombre_rol` varchar(50) NOT NULL,
  `descripcion` text DEFAULT NULL,
  `estado` enum('Activo','Inactivo') DEFAULT 'Activo',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `roles`
--

INSERT INTO `roles` (`id_rol`, `nombre_rol`, `descripcion`, `estado`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(1, 'Administrador', 'Acceso completo al sistema', 'Activo', '2025-10-22 17:00:03', '2025-10-22 17:00:03'),
(2, 'Propietario', 'Gestión de negocio y reportes', 'Activo', '2025-10-22 17:00:03', '2025-10-22 17:00:03'),
(3, 'Empleado', 'Ventas y atención al cliente', 'Activo', '2025-10-22 17:00:03', '2025-10-22 17:00:03');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `sedes`
--

CREATE TABLE `sedes` (
  `id_sede` int(11) NOT NULL,
  `nombre_sede` varchar(100) NOT NULL,
  `direccion` varchar(255) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `estado` enum('Activo','Inactivo') DEFAULT 'Activo',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `sedes`
--

INSERT INTO `sedes` (`id_sede`, `nombre_sede`, `direccion`, `telefono`, `estado`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(1, 'Sede Principal', 'Av. Principal 123', '555-0001', 'Activo', '2025-10-23 02:05:43', '2025-10-23 02:05:43'),
(2, 'Sede Centro', 'Calle Centro 456', '555-0002', 'Activo', '2025-10-23 02:05:43', '2025-10-23 02:05:43'),
(3, 'Sede Norte', 'Zona Norte 789', '555-0003', 'Activo', '2025-10-23 02:05:43', '2025-10-23 02:05:43'),
(4, 'Sede Occidental', 'Cra 6 #26-89', '312', 'Activo', '2025-10-27 05:04:39', '2025-10-28 23:55:28');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `id_usuario` int(11) NOT NULL,
  `nombre_usuario` varchar(50) NOT NULL,
  `contrasena` varchar(255) NOT NULL,
  `nombre_completo` varchar(100) NOT NULL,
  `correo` varchar(100) NOT NULL,
  `id_rol` int(11) NOT NULL,
  `id_sede` int(11) DEFAULT NULL,
  `estado` enum('Activo','Inactivo') DEFAULT 'Activo',
  `fecha_creacion` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`id_usuario`, `nombre_usuario`, `contrasena`, `nombre_completo`, `correo`, `id_rol`, `id_sede`, `estado`, `fecha_creacion`, `fecha_actualizacion`) VALUES
(1, 'admin', 'scrypt:32768:8:1$3W0rwzvl5XsYz5SR$1ab94110d3f32b95c31163e8774dcdb21677d53e8c31f260f4a15c5fa078a68fb9a6c4b2a4d539f435068e8169875b6d00195b34c15486b2539d584d4c22728c', 'Administrador Sistema', 'admin@florisdata.com', 1, 1, 'Activo', '2025-10-22 17:00:03', '2025-10-29 01:34:28'),
(2, 'pro', 'scrypt:32768:8:1$MycUOAV9Z4bfU8XO$b0e4e9782d0e37611e9028cfd6bbc8ffdff78df17f3a537496e15a37b3afcd4c2c0a2995cceb2103215499a055d79f4fc87362efa53295c1736380fae7363743', 'Maria García López', 'propietario@florisdata.com', 2, 2, 'Activo', '2025-10-22 17:00:03', '2025-10-29 01:34:36'),
(3, 'emp', 'scrypt:32768:8:1$2j0N6cd2G0J199a6$d015923fbcd4c1cea6ecfacfd28b62e34225c11cfe5a6977ee365d9af37cb22d4b3e406e0ed277465a9f546712bd2ac2e4b172c0e007eded0fec8e0f9e9b7378', 'Carlos Rodriguez Silva', 'carlos@florisdata.com', 3, 3, 'Activo', '2025-10-22 17:00:03', '2025-10-29 01:34:05'),
(5, 'emp2', 'scrypt:32768:8:1$TSRb4NdO4s46Y4uy$a2201f2fe22013ff295874888e1513f849429136f3b83e89b9f617e70c30871722104fd2e40c880b9eca8a74917a1059ca2289b02e54225c6d10013496b80538', 'Enrique', 'ana.martinez@email.com', 3, 1, 'Inactivo', '2025-10-26 23:42:08', '2025-10-29 01:28:38');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `ventas`
--

CREATE TABLE `ventas` (
  `id_venta` int(11) NOT NULL,
  `id_cliente` int(11) DEFAULT NULL,
  `id_usuario` int(11) NOT NULL,
  `id_sede` int(11) NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `metodo_pago` enum('Efectivo','Tarjeta','Transferencia') DEFAULT 'Efectivo',
  `estado` enum('Pendiente','Completada','Cancelada') DEFAULT 'Pendiente',
  `notas` text DEFAULT NULL,
  `fecha_venta` timestamp NOT NULL DEFAULT current_timestamp(),
  `fecha_actualizacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `ventas`
--

INSERT INTO `ventas` (`id_venta`, `id_cliente`, `id_usuario`, `id_sede`, `total`, `metodo_pago`, `estado`, `notas`, `fecha_venta`, `fecha_actualizacion`) VALUES
(1, 1, 1, 1, 110.00, 'Tarjeta', 'Completada', 'Entrega a domicilio', '2025-10-22 17:00:03', '2025-10-26 21:05:34'),
(2, 2, 3, 1, 255.00, 'Transferencia', 'Completada', 'Evento corporativo', '2025-10-22 17:00:03', '2025-10-26 21:05:34'),
(3, 3, 1, 1, 65.00, 'Efectivo', 'Completada', 'Aniversario', '2025-10-22 17:00:03', '2025-10-26 21:05:34'),
(4, NULL, 1, 1, 450.00, 'Efectivo', 'Completada', 'Cliente regular', '2025-10-25 20:05:16', '2025-10-26 21:05:34'),
(5, 1, 1, 1, 320.00, 'Tarjeta', 'Completada', 'Entrega a domicilio', '2025-10-25 20:05:16', '2025-10-26 21:05:34'),
(6, 2, 1, 1, 150.00, 'Transferencia', 'Cancelada', '', '2025-10-25 20:05:16', '2025-10-26 21:05:34'),
(8, 31403867, 1, 1, 250.00, 'Efectivo', 'Completada', '', '2025-10-25 20:09:24', '2025-10-26 21:05:34'),
(11, 31403867, 1, 1, 25.00, 'Transferencia', 'Cancelada', '', '2025-10-25 20:28:39', '2025-10-26 21:05:34'),
(14, NULL, 1, 1, 55.00, 'Efectivo', 'Completada', '', '2025-10-25 20:53:00', '2025-10-26 21:05:34'),
(16, 1, 1, 1, 25.00, 'Efectivo', 'Completada', '', '2025-10-26 20:46:19', '2025-10-26 21:05:34'),
(17, 1, 1, 1, 25.00, 'Efectivo', 'Cancelada', '', '2025-10-26 20:47:08', '2025-10-26 21:05:34'),
(18, 1, 1, 1, 250.00, 'Efectivo', 'Cancelada', '', '2025-10-26 20:56:41', '2025-10-26 21:05:34'),
(19, 1, 1, 1, 250.00, 'Efectivo', 'Cancelada', '', '2025-10-26 21:00:08', '2025-10-26 21:05:34'),
(20, NULL, 1, 3, 250.00, 'Efectivo', 'Cancelada', '', '2025-10-26 21:16:48', '2025-10-26 21:17:05'),
(21, NULL, 3, 3, 25.00, 'Efectivo', 'Completada', '', '2025-10-27 00:50:56', '2025-10-27 00:50:56'),
(22, 1, 1, 4, 90.00, 'Efectivo', 'Completada', '', '2025-10-29 00:08:25', '2025-10-29 00:08:25');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `alertas`
--
ALTER TABLE `alertas`
  ADD PRIMARY KEY (`id_alerta`),
  ADD KEY `id_usuario` (`id_usuario`);

--
-- Indices de la tabla `categorias`
--
ALTER TABLE `categorias`
  ADD PRIMARY KEY (`id_categoria`),
  ADD UNIQUE KEY `nombre_categoria` (`nombre_categoria`);

--
-- Indices de la tabla `citas`
--
ALTER TABLE `citas`
  ADD PRIMARY KEY (`id_cita`),
  ADD UNIQUE KEY `unique_sede_datetime` (`id_sede`,`fecha_cita`,`hora_cita`),
  ADD KEY `id_usuario` (`id_usuario`),
  ADD KEY `idx_fecha_cita` (`fecha_cita`),
  ADD KEY `idx_sede_fecha` (`id_sede`,`fecha_cita`),
  ADD KEY `idx_cliente_fecha` (`id_cliente`,`fecha_cita`),
  ADD KEY `idx_estado` (`estado`);

--
-- Indices de la tabla `clientes`
--
ALTER TABLE `clientes`
  ADD PRIMARY KEY (`id_cliente`);

--
-- Indices de la tabla `detalles_pedido`
--
ALTER TABLE `detalles_pedido`
  ADD PRIMARY KEY (`id_detalle`),
  ADD KEY `id_pedido` (`id_pedido`),
  ADD KEY `id_producto` (`id_producto`);

--
-- Indices de la tabla `detalles_venta`
--
ALTER TABLE `detalles_venta`
  ADD PRIMARY KEY (`id_detalle`),
  ADD KEY `id_venta` (`id_venta`),
  ADD KEY `id_producto` (`id_producto`);

--
-- Indices de la tabla `historial_citas`
--
ALTER TABLE `historial_citas`
  ADD PRIMARY KEY (`id_historial`),
  ADD KEY `id_cita` (`id_cita`),
  ADD KEY `id_usuario` (`id_usuario`);

--
-- Indices de la tabla `inventario`
--
ALTER TABLE `inventario`
  ADD PRIMARY KEY (`id_inventario`),
  ADD UNIQUE KEY `unique_product_sede` (`id_producto`,`id_sede`),
  ADD KEY `id_sede` (`id_sede`),
  ADD KEY `id_proveedor` (`id_proveedor`);

--
-- Indices de la tabla `movimientos_inventario`
--
ALTER TABLE `movimientos_inventario`
  ADD PRIMARY KEY (`id_movimiento`),
  ADD KEY `id_inventario` (`id_inventario`),
  ADD KEY `id_usuario` (`id_usuario`),
  ADD KEY `fk_movimientos_proveedor` (`id_proveedor`);

--
-- Indices de la tabla `pedidos`
--
ALTER TABLE `pedidos`
  ADD PRIMARY KEY (`id_pedido`),
  ADD KEY `id_cliente` (`id_cliente`),
  ADD KEY `id_usuario` (`id_usuario`),
  ADD KEY `pedidos_ibfk_sede` (`id_sede`);

--
-- Indices de la tabla `productos`
--
ALTER TABLE `productos`
  ADD PRIMARY KEY (`id_producto`),
  ADD KEY `id_categoria` (`id_categoria`);

--
-- Indices de la tabla `proveedores`
--
ALTER TABLE `proveedores`
  ADD PRIMARY KEY (`id_proveedor`);

--
-- Indices de la tabla `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id_rol`),
  ADD UNIQUE KEY `nombre_rol` (`nombre_rol`);

--
-- Indices de la tabla `sedes`
--
ALTER TABLE `sedes`
  ADD PRIMARY KEY (`id_sede`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id_usuario`),
  ADD UNIQUE KEY `nombre_usuario` (`nombre_usuario`),
  ADD UNIQUE KEY `correo` (`correo`),
  ADD KEY `id_rol` (`id_rol`),
  ADD KEY `fk_usuarios_sede` (`id_sede`);

--
-- Indices de la tabla `ventas`
--
ALTER TABLE `ventas`
  ADD PRIMARY KEY (`id_venta`),
  ADD KEY `id_cliente` (`id_cliente`),
  ADD KEY `id_usuario` (`id_usuario`),
  ADD KEY `fk_ventas_sede` (`id_sede`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `alertas`
--
ALTER TABLE `alertas`
  MODIFY `id_alerta` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `categorias`
--
ALTER TABLE `categorias`
  MODIFY `id_categoria` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `citas`
--
ALTER TABLE `citas`
  MODIFY `id_cita` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT de la tabla `detalles_pedido`
--
ALTER TABLE `detalles_pedido`
  MODIFY `id_detalle` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT de la tabla `detalles_venta`
--
ALTER TABLE `detalles_venta`
  MODIFY `id_detalle` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- AUTO_INCREMENT de la tabla `historial_citas`
--
ALTER TABLE `historial_citas`
  MODIFY `id_historial` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT de la tabla `inventario`
--
ALTER TABLE `inventario`
  MODIFY `id_inventario` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=99;

--
-- AUTO_INCREMENT de la tabla `movimientos_inventario`
--
ALTER TABLE `movimientos_inventario`
  MODIFY `id_movimiento` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=52;

--
-- AUTO_INCREMENT de la tabla `pedidos`
--
ALTER TABLE `pedidos`
  MODIFY `id_pedido` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT de la tabla `productos`
--
ALTER TABLE `productos`
  MODIFY `id_producto` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT de la tabla `proveedores`
--
ALTER TABLE `proveedores`
  MODIFY `id_proveedor` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `roles`
--
ALTER TABLE `roles`
  MODIFY `id_rol` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `sedes`
--
ALTER TABLE `sedes`
  MODIFY `id_sede` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id_usuario` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `ventas`
--
ALTER TABLE `ventas`
  MODIFY `id_venta` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `alertas`
--
ALTER TABLE `alertas`
  ADD CONSTRAINT `alertas_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`);

--
-- Filtros para la tabla `citas`
--
ALTER TABLE `citas`
  ADD CONSTRAINT `citas_ibfk_1` FOREIGN KEY (`id_cliente`) REFERENCES `clientes` (`id_cliente`),
  ADD CONSTRAINT `citas_ibfk_2` FOREIGN KEY (`id_sede`) REFERENCES `sedes` (`id_sede`),
  ADD CONSTRAINT `citas_ibfk_3` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`);

--
-- Filtros para la tabla `detalles_pedido`
--
ALTER TABLE `detalles_pedido`
  ADD CONSTRAINT `detalles_pedido_ibfk_1` FOREIGN KEY (`id_pedido`) REFERENCES `pedidos` (`id_pedido`) ON DELETE CASCADE,
  ADD CONSTRAINT `detalles_pedido_ibfk_2` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`);

--
-- Filtros para la tabla `detalles_venta`
--
ALTER TABLE `detalles_venta`
  ADD CONSTRAINT `detalles_venta_ibfk_1` FOREIGN KEY (`id_venta`) REFERENCES `ventas` (`id_venta`) ON DELETE CASCADE,
  ADD CONSTRAINT `detalles_venta_ibfk_2` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`);

--
-- Filtros para la tabla `historial_citas`
--
ALTER TABLE `historial_citas`
  ADD CONSTRAINT `historial_citas_ibfk_1` FOREIGN KEY (`id_cita`) REFERENCES `citas` (`id_cita`) ON DELETE CASCADE,
  ADD CONSTRAINT `historial_citas_ibfk_2` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`);

--
-- Filtros para la tabla `inventario`
--
ALTER TABLE `inventario`
  ADD CONSTRAINT `inventario_ibfk_1` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`) ON DELETE CASCADE,
  ADD CONSTRAINT `inventario_ibfk_2` FOREIGN KEY (`id_sede`) REFERENCES `sedes` (`id_sede`) ON DELETE CASCADE,
  ADD CONSTRAINT `inventario_ibfk_3` FOREIGN KEY (`id_proveedor`) REFERENCES `proveedores` (`id_proveedor`) ON DELETE SET NULL;

--
-- Filtros para la tabla `movimientos_inventario`
--
ALTER TABLE `movimientos_inventario`
  ADD CONSTRAINT `fk_movimientos_proveedor` FOREIGN KEY (`id_proveedor`) REFERENCES `proveedores` (`id_proveedor`) ON DELETE SET NULL,
  ADD CONSTRAINT `movimientos_inventario_ibfk_2` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`);

--
-- Filtros para la tabla `pedidos`
--
ALTER TABLE `pedidos`
  ADD CONSTRAINT `pedidos_ibfk_1` FOREIGN KEY (`id_cliente`) REFERENCES `clientes` (`id_cliente`),
  ADD CONSTRAINT `pedidos_ibfk_2` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`),
  ADD CONSTRAINT `pedidos_ibfk_sede` FOREIGN KEY (`id_sede`) REFERENCES `sedes` (`id_sede`) ON DELETE SET NULL;

--
-- Filtros para la tabla `productos`
--
ALTER TABLE `productos`
  ADD CONSTRAINT `productos_ibfk_1` FOREIGN KEY (`id_categoria`) REFERENCES `categorias` (`id_categoria`);

--
-- Filtros para la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD CONSTRAINT `fk_usuarios_sede` FOREIGN KEY (`id_sede`) REFERENCES `sedes` (`id_sede`) ON DELETE SET NULL,
  ADD CONSTRAINT `usuarios_ibfk_1` FOREIGN KEY (`id_rol`) REFERENCES `roles` (`id_rol`);

--
-- Filtros para la tabla `ventas`
--
ALTER TABLE `ventas`
  ADD CONSTRAINT `fk_ventas_sede` FOREIGN KEY (`id_sede`) REFERENCES `sedes` (`id_sede`),
  ADD CONSTRAINT `ventas_ibfk_1` FOREIGN KEY (`id_cliente`) REFERENCES `clientes` (`id_cliente`),
  ADD CONSTRAINT `ventas_ibfk_2` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id_usuario`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
