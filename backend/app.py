from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import mysql.connector
import os
import uuid
from datetime import datetime, date, timezone, timedelta
from functools import wraps
from werkzeug.security import generate_password_hash, check_password_hash

# ========== IMPORTS PARA EXPORTACIÓN ==========
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
import io
from flask import send_file

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173"])

# Configuración para archivos
UPLOAD_FOLDER = r'C:\Users\risin\Desktop\Sexto Semestre\Bases de datos\FlorisData\upload'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

# Configuración de BD
DB_CONFIG = {
    'host': 'localhost',
    'port': 3307,
    'user': 'root',
    'password': '',
    'database': 'florisdata'
}

def get_db_connection():
    return mysql.connector.connect(**DB_CONFIG)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def serialize_datetime(obj):
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    return obj

def convert_empty_to_none(value):
    if value == '' or value is None:
        return None
    return value

def convert_to_int_or_none(value):
    if not value or value == '':
        return None
    try:
        return int(value)
    except (ValueError, TypeError):
        return None

def format_datetime(dt):
    if dt is None:
        return None
    return dt.strftime('%Y-%m-%d %H:%M:%S')

def format_date(d):
    if d is None:
        return None
    return d.strftime('%Y-%m-%d')

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ========== 🔒 FUNCIONES DE AUTENTICACIÓN Y AUTORIZACIÓN ==========

def get_current_user():
    """
    Obtiene el usuario actual desde el header X-User-Id
    Retorna objeto usuario con id_usuario, id_rol, id_sede, etc.
    """
    user_id = request.headers.get('X-User-Id')
    if not user_id:
        return None
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT u.*, r.nombre_rol 
            FROM usuarios u 
            JOIN roles r ON u.id_rol = r.id_rol 
            WHERE u.id_usuario = %s AND u.estado = 'Activo'
        """, (user_id,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        return user
    except Exception as e:
        print(f"Error obteniendo usuario actual: {e}")
        return None

def require_auth(f):
    """Decorator para requerir autenticación en endpoints"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        # Pasar el usuario como primer argumento a la función
        return f(user, *args, **kwargs)
    return decorated_function

def apply_sede_filter(user, base_query, table_alias=''):
    """
    Agrega filtro de sede si el usuario es empleado (id_rol=3)
    Si es Admin (id_rol=1) o Gerente (id_rol=2) no filtra nada
    
    Args:
        user: objeto usuario actual
        base_query: query SQL base
        table_alias: alias de la tabla (ej: 'v' para ventas)
    
    Returns:
        query modificada con filtro de sede si aplica
    """
    if user['id_rol'] == 3:  # Empleado
        prefix = f"{table_alias}." if table_alias else ""
        return f"{base_query} AND {prefix}id_sede = {user['id_sede']}"
    return base_query  # Admin y Gerente ven todo

from werkzeug.security import generate_password_hash, check_password_hash

# ========== LOGIN ==========

@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json(silent=True) or request.form.to_dict() or {}
        nombre_usuario = data.get('nombre_usuario')
        contrasena = data.get('contrasena')
        
        if not nombre_usuario or not contrasena:
            return jsonify({'error': 'Usuario y contraseña requeridos'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT u.*, r.nombre_rol
            FROM usuarios u
            JOIN roles r ON u.id_rol = r.id_rol
            WHERE u.nombre_usuario = %s AND u.estado = 'Activo'
        """
        cursor.execute(query, (nombre_usuario,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        
        if not user:
            return jsonify({'error': 'Usuario no encontrado o inactivo'}), 401
        
        # ✅ VERIFICAR HASH EN LUGAR DE COMPARACIÓN DIRECTA
        if not check_password_hash(user['contrasena'], contrasena):
            return jsonify({'error': 'Credenciales inválidas'}), 401
        
        return jsonify({
            'token': 'jwt-token-mock',
            'usuario': user
        })
    except Exception as e:
        print(f"Error en login: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


# ========== USER DATA ==========

@app.route('/api/user/<int:user_id>', methods=['GET'])
def get_user(user_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT u.*, r.nombre_rol
            FROM usuarios u
            JOIN roles r ON u.id_rol = r.id_rol
            WHERE u.id_usuario = %s
        """
        cursor.execute(query, (user_id,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        
        if not user:
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        return jsonify(user)
    except Exception as e:
        print(f"Error obteniendo datos de usuario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


# ========== USUARIOS CRUD ==========

@app.route('/api/users', methods=['GET'])
def get_users():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT
                u.id_usuario, u.nombre_usuario, u.nombre_completo, u.correo,
                u.id_rol, u.id_sede, u.estado, u.fecha_creacion, u.fecha_actualizacion,
                r.nombre_rol, s.nombre_sede
            FROM usuarios u
            LEFT JOIN roles r ON u.id_rol = r.id_rol
            LEFT JOIN sedes s ON u.id_sede = s.id_sede
            WHERE 1=1
        """
        
        # 🔒 Empleados solo ven usuarios de su sede
        if user['id_rol'] == 3:
            query += f" AND u.id_sede = {user['id_sede']}"
        
        query += " ORDER BY u.id_usuario ASC"
        
        cursor.execute(query)
        users = cursor.fetchall()
        
        for u in users:
            if 'fecha_creacion' in u and u['fecha_creacion']:
                u['fecha_creacion'] = format_datetime(u['fecha_creacion'])
            if 'fecha_actualizacion' in u and u['fecha_actualizacion']:
                u['fecha_actualizacion'] = format_datetime(u['fecha_actualizacion'])
        
        cursor.close()
        conn.close()
        return jsonify(users)
    except Exception as e:
        print(f"Error obteniendo usuarios: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


@app.route('/api/users', methods=['POST'])
def create_user():
    try:
        data = request.get_json()
        nombre_usuario = data.get('nombre_usuario')
        contrasena = data.get('contrasena')
        nombre_completo = data.get('nombre_completo')
        correo = data.get('correo')
        id_rol = data.get('id_rol')
        id_sede = data.get('id_sede')
        estado = data.get('estado', 'Activo')
        
        if not nombre_usuario or not contrasena or not nombre_completo or not correo or not id_rol:
            return jsonify({'error': 'Faltan campos obligatorios'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT id_usuario FROM usuarios WHERE nombre_usuario = %s", (nombre_usuario,))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'error': 'El nombre de usuario ya existe'}), 400
        
        cursor.execute("SELECT id_usuario FROM usuarios WHERE correo = %s", (correo,))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'error': 'El correo ya está registrado'}), 400
        
        # ✅ HASHEAR LA CONTRASEÑA ANTES DE GUARDAR
        contrasena_hash = generate_password_hash(contrasena)
        
        cursor.execute("""
            INSERT INTO usuarios (nombre_usuario, contrasena, nombre_completo, correo, id_rol, id_sede, estado)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, (nombre_usuario, contrasena_hash, nombre_completo, correo, id_rol, id_sede, estado))
        
        id_usuario = cursor.lastrowid
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'id_usuario': id_usuario,
            'message': 'Usuario creado exitosamente'
        }), 201
    except Exception as e:
        print(f"Error creando usuario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


@app.route('/api/users/<int:user_id>', methods=['PUT'])
def update_user(user_id):
    try:
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM usuarios WHERE id_usuario = %s", (user_id,))
        user = cursor.fetchone()
        
        if not user:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        nombre_usuario = data.get('nombre_usuario', user['nombre_usuario'])
        nombre_completo = data.get('nombre_completo', user['nombre_completo'])
        correo = data.get('correo', user['correo'])
        id_rol = data.get('id_rol', user['id_rol'])
        id_sede = data.get('id_sede', user['id_sede'])
        estado = data.get('estado', user['estado'])
        
        # ✅ Si se envía nueva contraseña, hashearla
        if 'contrasena' in data and data['contrasena']:
            contrasena_hash = generate_password_hash(data['contrasena'])
            cursor.execute("""
                UPDATE usuarios
                SET nombre_usuario = %s, contrasena = %s, nombre_completo = %s, correo = %s,
                    id_rol = %s, id_sede = %s, estado = %s
                WHERE id_usuario = %s
            """, (nombre_usuario, contrasena_hash, nombre_completo, correo, id_rol, id_sede, estado, user_id))
        else:
            cursor.execute("""
                UPDATE usuarios
                SET nombre_usuario = %s, nombre_completo = %s, correo = %s,
                    id_rol = %s, id_sede = %s, estado = %s
                WHERE id_usuario = %s
            """, (nombre_usuario, nombre_completo, correo, id_rol, id_sede, estado, user_id))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Usuario actualizado exitosamente'
        })
    except Exception as e:
        print(f"Error actualizando usuario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


@app.route('/api/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM usuarios WHERE id_usuario = %s", (user_id,))
        user = cursor.fetchone()
        
        if not user:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        cursor.execute("UPDATE usuarios SET estado = 'Inactivo' WHERE id_usuario = %s", (user_id,))
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Usuario desactivado exitosamente'
        })
    except Exception as e:
        print(f"Error eliminando usuario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/roles', methods=['GET'])
def get_roles():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM roles WHERE estado = 'Activo' ORDER BY id_rol ASC")
        roles = cursor.fetchall()
        cursor.close()
        conn.close()
        return jsonify(roles)
    except Exception as e:
        print(f"Error obteniendo roles: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== PRODUCTOS (sin filtro de sede, los productos son globales) ==========

@app.route('/api/products', methods=['GET'])
def get_products():
    """Obtener todos los productos con precio de compra y margen"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT 
                p.*,
                c.nombre_categoria as category,
                p.precio_compra,
                p.margen_ganancia
            FROM productos p
            JOIN categorias c ON p.id_categoria = c.id_categoria
            ORDER BY p.id_producto ASC
        """
        cursor.execute(query)
        products = cursor.fetchall()
        cursor.close()
        conn.close()
        return jsonify(products)
    except Exception as e:
        print(f"Error obteniendo productos: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


@app.route('/api/products', methods=['POST'])
def create_product():
    """Crear nuevo producto con precio de compra"""
    try:
        data = request.get_json()
        nombre_producto = data.get('productname') or data.get('nombre_producto')
        descripcion = data.get('description') or data.get('descripcion', '')
        precio = data.get('price') or data.get('precio')
        precio_compra = data.get('precio_compra', 0)  # ✅ Nuevo
        categoria = data.get('category') or data.get('categoria')
        estado = data.get('state') or data.get('status') or data.get('estado', 'Disponible')
        url_imagen = data.get('imageUrl') or data.get('imageurl') or data.get('url_imagen', '')
        
        if not all([nombre_producto, precio, categoria]):
            return jsonify({'error': 'Nombre, precio y categoría son requeridos'}), 400
        
        # ✅ Validar que precio de venta sea mayor que precio de compra
        if float(precio_compra) > 0 and float(precio_compra) >= float(precio):
            return jsonify({'error': 'El precio de venta debe ser mayor al precio de compra'}), 400
        
        if estado not in ['Disponible', 'No_Disponible']:
            estado = 'Disponible'
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT id_categoria FROM categorias WHERE nombre_categoria = %s", (categoria,))
        categoria_obj = cursor.fetchone()
        
        if not categoria_obj:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Categoría no válida'}), 400
        
        query = """
            INSERT INTO productos (nombre_producto, descripcion, precio, precio_compra, id_categoria, estado, url_imagen)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """
        cursor.execute(query, (
            nombre_producto,
            descripcion,
            float(precio),
            float(precio_compra),  # ✅ Nuevo
            categoria_obj['id_categoria'],
            estado,
            url_imagen
        ))
        
        conn.commit()
        product_id = cursor.lastrowid
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'productid': product_id,
            'message': 'Producto creado exitosamente'
        }), 201
    except Exception as e:
        print(f"Error creando producto: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


@app.route('/api/products/<int:product_id>', methods=['PUT'])
def update_product(product_id):
    """Actualizar producto con precio de compra"""
    try:
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM productos WHERE id_producto = %s", (product_id,))
        product = cursor.fetchone()
        
        if not product:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Producto no encontrado'}), 404
        
        # Obtener precio_compra
        precio_compra = float(data.get('precio_compra', product.get('precio_compra', 0)))  # ✅ Nuevo
        precio = float(data.get('price') or data.get('precio', product['precio']))
        
        # ✅ Validar que precio de venta sea mayor que precio de compra
        if precio_compra > 0 and precio_compra >= precio:
            cursor.close()
            conn.close()
            return jsonify({'error': 'El precio de venta debe ser mayor al precio de compra'}), 400
        
        categoria_id = product['id_categoria']
        categoria = data.get('category') or data.get('categoria')
        
        if categoria:
            cursor.execute("SELECT id_categoria FROM categorias WHERE nombre_categoria = %s", (categoria,))
            categoria_obj = cursor.fetchone()
            if categoria_obj:
                categoria_id = categoria_obj['id_categoria']
        
        estado = data.get('state') or data.get('status') or data.get('estado', product['estado'])
        if estado not in ['Disponible', 'No_Disponible']:
            estado = product['estado']
        
        query = """
            UPDATE productos
            SET nombre_producto = %s, descripcion = %s, precio = %s, precio_compra = %s, id_categoria = %s, estado = %s, url_imagen = %s
            WHERE id_producto = %s
        """
        cursor.execute(query, (
            data.get('productname') or data.get('nombre_producto', product['nombre_producto']),
            data.get('description') or data.get('descripcion', product['descripcion']),
            precio,
            precio_compra,  # ✅ Nuevo
            categoria_id,
            estado,
            data.get('imageUrl') or data.get('imageurl') or data.get('url_imagen', product['url_imagen']),
            product_id
        ))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Producto actualizado exitosamente'
        })
    except Exception as e:
        print(f"Error actualizando producto: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


@app.route('/api/products/<int:product_id>', methods=['DELETE'])
def delete_product(product_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM productos WHERE id_producto = %s", (product_id,))
        product = cursor.fetchone()
        
        if not product:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Producto no encontrado'}), 404
        
        cursor.execute("DELETE FROM productos WHERE id_producto = %s", (product_id,))
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Producto eliminado exitosamente'
        })
    except Exception as e:
        print(f"Error eliminando producto: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== UPLOAD DE IMÁGENES ==========

@app.route('/api/upload-image', methods=['POST'])
def upload_image():
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No se envió ningún archivo'}), 400
        
        file = request.files['image']
        
        if file.filename == '':
            return jsonify({'error': 'No se seleccionó ningún archivo'}), 400
        
        if file and allowed_file(file.filename):
            file_extension = file.filename.rsplit('.', 1)[1].lower()
            unique_filename = f"{uuid.uuid4()}.{file_extension}"
            file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
            file.save(file_path)
            
            file_url = f"/api/images/{unique_filename}"
            
            return jsonify({
                'success': True,
                'filename': unique_filename,
                'url': file_url,
                'imageUrl': file_url
            })
        else:
            return jsonify({'error': 'Tipo de archivo no permitido'}), 400
    except Exception as e:
        print(f"Error subiendo imagen: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== 🔒 INVENTARIO CON FILTRO DE SEDE ==========

@app.route('/api/inventory', methods=['GET'])
def get_inventory():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        show_deleted = request.args.get('show_deleted', 'false').lower() == 'true'
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT 
                i.id_inventario, i.id_producto, i.id_sede, i.id_proveedor,
                i.cantidad, i.stock_minimo, i.estado,
                p.nombre_producto, p.descripcion, p.precio, p.url_imagen,
                c.nombre_categoria as categoria,
                s.nombre_sede,
                pr.nombre_completo as proveedor
            FROM inventario i
            JOIN productos p ON i.id_producto = p.id_producto
            JOIN categorias c ON p.id_categoria = c.id_categoria
            JOIN sedes s ON i.id_sede = s.id_sede
            LEFT JOIN proveedores pr ON i.id_proveedor = pr.id_proveedor
            WHERE 1=1
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND i.id_sede = {user['id_sede']}"
        
        if not show_deleted:
            query += " AND i.estado = 'Activo'"
        
        query += " ORDER BY i.id_inventario DESC"
        
        cursor.execute(query)
        inventory = cursor.fetchall()
        cursor.close()
        conn.close()
        
        return jsonify(inventory)
    except Exception as e:
        print(f"Error obteniendo inventario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/inventory', methods=['POST'])
def add_inventory():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        id_producto = data.get('id_producto')
        id_sede = data.get('id_sede')
        id_proveedor = data.get('id_proveedor')
        cantidad = data.get('cantidad')
        stock_minimo = data.get('stock_minimo', 10)
        estado = data.get('estado', 'Activo')
        
        # 🔒 Empleados solo pueden agregar a su sede
        if user['id_rol'] == 3:
            if id_sede != user['id_sede']:
                return jsonify({'error': 'No puede agregar inventario a otras sedes'}), 403
        
        if not all([id_producto, id_sede, cantidad]):
            return jsonify({'error': 'Producto, sede y cantidad son requeridos'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute(
            "SELECT * FROM inventario WHERE id_producto = %s AND id_sede = %s",
            (id_producto, id_sede)
        )
        
        existing = cursor.fetchone()
        
        if existing:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Este producto ya existe en esta sede'}), 400
        
        query = """
            INSERT INTO inventario (id_producto, id_sede, id_proveedor, cantidad, stock_minimo, estado)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        cursor.execute(query, (
            int(id_producto),
            int(id_sede),
            int(id_proveedor) if id_proveedor else None,
            int(cantidad),
            int(stock_minimo),
            estado
        ))
        
        conn.commit()
        inventory_id = cursor.lastrowid
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'id_inventario': inventory_id,
            'message': 'Inventario agregado exitosamente'
        }), 201
    except Exception as e:
        print(f"Error agregando inventario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/inventory/<int:id>', methods=['PUT'])
def update_inventory(id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM inventario WHERE id_inventario = %s", (id,))
        inventory = cursor.fetchone()
        
        if not inventory:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Registro de inventario no encontrado'}), 404
        
        # 🔒 Empleados solo pueden editar inventario de su sede
        if user['id_rol'] == 3:
            if inventory['id_sede'] != user['id_sede']:
                cursor.close()
                conn.close()
                return jsonify({'error': 'No puede editar inventario de otras sedes'}), 403
        
        cantidad_anterior = inventory['cantidad']
        
        id_producto = data.get('id_producto', inventory['id_producto'])
        id_sede = data.get('id_sede', inventory['id_sede'])
        id_proveedor = data.get('id_proveedor', inventory['id_proveedor'])
        cantidad = data.get('cantidad', inventory['cantidad'])
        stock_minimo = data.get('stock_minimo', inventory['stock_minimo'])
        estado = data.get('estado', inventory['estado'])
        
        motivo = data.get('motivo', 'Edición manual de inventario')
        id_usuario = user['id_usuario']
        
        query = """
            UPDATE inventario
            SET id_producto = %s, id_sede = %s, id_proveedor = %s, cantidad = %s, stock_minimo = %s, estado = %s
            WHERE id_inventario = %s
        """
        cursor.execute(query, (
            int(id_producto),
            int(id_sede),
            int(id_proveedor) if id_proveedor else None,
            int(cantidad),
            int(stock_minimo),
            estado,
            id
        ))
        
        cantidad_nueva = int(cantidad)
        if cantidad_nueva != cantidad_anterior:
            cursor.execute("""
                INSERT INTO movimientos_inventario
                (id_inventario, id_proveedor, tipo_movimiento, cantidad, cantidad_anterior, cantidad_nueva, motivo, id_usuario)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                id,
                None,
                'Ajuste',
                cantidad_nueva,
                cantidad_anterior,
                cantidad_nueva,
                motivo,
                id_usuario
            ))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Inventario actualizado exitosamente',
            'cantidad_anterior': cantidad_anterior,
            'cantidad_nueva': cantidad_nueva,
            'movimiento_registrado': cantidad_nueva != cantidad_anterior
        })
    except Exception as e:
        print(f"Error actualizando inventario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/inventory/<int:id>', methods=['DELETE'])
def delete_inventory(id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT i.*, p.nombre_producto, s.nombre_sede
            FROM inventario i
            JOIN productos p ON i.id_producto = p.id_producto
            JOIN sedes s ON i.id_sede = s.id_sede
            WHERE i.id_inventario = %s
        """, (id,))
        inventory = cursor.fetchone()
        
        if not inventory:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Registro no encontrado'}), 404
        
        # 🔒 Empleados solo pueden eliminar inventario de su sede
        if user['id_rol'] == 3:
            if inventory['id_sede'] != user['id_sede']:
                cursor.close()
                conn.close()
                return jsonify({'error': 'No puede eliminar inventario de otras sedes'}), 403
        
        cursor.execute("""
            INSERT INTO movimientos_inventario
            (id_inventario, id_proveedor, tipo_movimiento, cantidad, cantidad_anterior,
             cantidad_nueva, motivo, id_usuario, nombre_producto_snapshot, nombre_sede_snapshot)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            id,
            None,
            'Eliminación',
            inventory['cantidad'],
            inventory['cantidad'],
            0,
            f"Eliminación de {inventory['nombre_producto']} de inventario",
            user['id_usuario'],
            inventory['nombre_producto'],
            inventory['nombre_sede']
        ))
        
        cursor.execute("DELETE FROM inventario WHERE id_inventario = %s", (id,))
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Inventario eliminado exitosamente'
        }), 200
    except Exception as e:
        print(f"Error eliminando inventario: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

# ========== MOVIMIENTOS DE INVENTARIO ==========

@app.route('/api/inventory/movement', methods=['POST'])
def register_inventory_movement():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        id_producto = data.get('id_producto')
        id_sede = data.get('id_sede')
        id_proveedor = convert_to_int_or_none(data.get('id_proveedor'))
        tipo_movimiento = data.get('tipo_movimiento', 'Entrada')
        cantidad = data.get('cantidad')
        stock_minimo = data.get('stock_minimo', 10)
        motivo = convert_empty_to_none(data.get('motivo', ''))
        id_usuario = user['id_usuario']
        
        # 🔒 Empleados solo pueden hacer movimientos en su sede
        if user['id_rol'] == 3:
            if id_sede != user['id_sede']:
                return jsonify({'error': 'No puede hacer movimientos en otras sedes'}), 403
        
        if not all([id_producto, id_sede, cantidad]):
            return jsonify({'error': 'Producto, sede y cantidad son requeridos'}), 400
        
        if tipo_movimiento not in ['Entrada', 'Salida', 'Ajuste']:
            return jsonify({'error': 'Tipo de movimiento inválido'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute(
            "SELECT * FROM inventario WHERE id_producto = %s AND id_sede = %s",
            (id_producto, id_sede)
        )
        
        inventario = cursor.fetchone()
        
        if not inventario:
            cursor.execute("""
                INSERT INTO inventario (id_producto, id_sede, id_proveedor, cantidad, stock_minimo, estado)
                VALUES (%s, %s, %s, 0, %s, 'Activo')
            """, (id_producto, id_sede, id_proveedor, int(stock_minimo)))
            conn.commit()
            
            cursor.execute(
                "SELECT * FROM inventario WHERE id_producto = %s AND id_sede = %s",
                (id_producto, id_sede)
            )
            inventario = cursor.fetchone()
        else:
            if tipo_movimiento == 'Entrada' and id_proveedor:
                cursor.execute(
                    "UPDATE inventario SET id_proveedor = %s WHERE id_inventario = %s",
                    (id_proveedor, inventario['id_inventario'])
                )
                conn.commit()
        
        id_inventario = inventario['id_inventario']
        cantidad_anterior = inventario['cantidad']
        cantidad_int = int(cantidad)
        
        if tipo_movimiento == 'Entrada':
            cantidad_nueva = cantidad_anterior + cantidad_int
            if not motivo:
                motivo = 'Entrada de mercancía'
        elif tipo_movimiento == 'Salida':
            if cantidad_anterior < cantidad_int:
                cursor.close()
                conn.close()
                return jsonify({'error': f'Stock insuficiente. Disponible: {cantidad_anterior}'}), 400
            cantidad_nueva = cantidad_anterior - cantidad_int
            if not motivo:
                motivo = 'Venta o salida de producto'
        elif tipo_movimiento == 'Ajuste':
            cantidad_nueva = cantidad_int
            if not motivo:
                motivo = 'Ajuste de inventario'
        
        cursor.execute(
            "UPDATE inventario SET cantidad = %s, stock_minimo = %s WHERE id_inventario = %s",
            (cantidad_nueva, int(stock_minimo), id_inventario)
        )
        
        cursor.execute("""
            INSERT INTO movimientos_inventario
            (id_inventario, id_proveedor, tipo_movimiento, cantidad, cantidad_anterior, cantidad_nueva, motivo, id_usuario)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            id_inventario,
            id_proveedor if tipo_movimiento == 'Entrada' else None,
            tipo_movimiento,
            cantidad_int,
            cantidad_anterior,
            cantidad_nueva,
            motivo,
            id_usuario
        ))
        
        conn.commit()
        movement_id = cursor.lastrowid
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'id_movimiento': movement_id,
            'message': f'{tipo_movimiento} registrada exitosamente',
            'cantidad_anterior': cantidad_anterior,
            'cantidad_movimiento': cantidad_int,
            'cantidad_nueva': cantidad_nueva
        }), 201
    except Exception as e:
        print(f"Error registrando movimiento: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/inventory/movements', methods=['GET'])
def get_inventory_movements():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                m.id_movimiento, m.id_inventario,
                COALESCE(p.id_producto, -1) as id_producto,
                COALESCE(m.nombre_producto_snapshot, p.nombre_producto, 'Producto eliminado') as nombre_producto,
                COALESCE(m.nombre_sede_snapshot, s.nombre_sede, 'Sede eliminada') as nombre_sede,
                pr.nombre_completo as proveedor,
                m.tipo_movimiento, m.cantidad, m.cantidad_anterior, m.cantidad_nueva,
                m.motivo, u.nombre_completo as usuario, m.fecha_movimiento
            FROM movimientos_inventario m
            LEFT JOIN inventario i ON m.id_inventario = i.id_inventario
            LEFT JOIN productos p ON i.id_producto = p.id_producto
            LEFT JOIN sedes s ON i.id_sede = s.id_sede
            LEFT JOIN proveedores pr ON m.id_proveedor = pr.id_proveedor
            LEFT JOIN usuarios u ON m.id_usuario = u.id_usuario
            WHERE 1=1
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND (s.id_sede = {user['id_sede']} OR m.nombre_sede_snapshot = (SELECT nombre_sede FROM sedes WHERE id_sede = {user['id_sede']}))"
        
        query += " ORDER BY m.fecha_movimiento DESC LIMIT 200"
        
        cursor.execute(query)
        movements = cursor.fetchall()
        cursor.close()
        conn.close()
        
        return jsonify(movements)
    except Exception as e:
        print(f"Error obteniendo movimientos: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== ENDPOINTS AUXILIARES ==========
@app.route('/api/locations', methods=['GET'])
def get_locations():
    """Obtener todas las sedes (activas e inactivas)"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT 
                id_sede, 
                nombre_sede, 
                direccion, 
                telefono, 
                estado,
                fecha_creacion,
                fecha_actualizacion
            FROM sedes
            ORDER BY nombre_sede ASC
        """
        
        cursor.execute(query)
        locations = cursor.fetchall()
        cursor.close()
        conn.close()
        
        return jsonify(locations)
    except Exception as e:
        print(f"Error obteniendo sedes: {e}")
        return jsonify({'error': str(e)}), 500

# ========== PROVEEDORES CRUD ==========

@app.route('/api/providers', methods=['GET'])
def get_providers():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = "SELECT * FROM proveedores ORDER BY nombre_completo ASC"
        cursor.execute(query)
        providers = cursor.fetchall()
        cursor.close()
        conn.close()
        return jsonify(providers)
    except Exception as e:
        print(f"Error obteniendo proveedores: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/providers', methods=['POST'])
def create_provider():
    try:
        data = request.get_json()
        nombre_completo = data.get('nombre_completo')
        empresa = data.get('empresa', '')
        telefono = data.get('telefono', '')
        correo = data.get('correo', '')
        direccion = data.get('direccion', '')
        estado = data.get('estado', 'Activo')
        
        if not nombre_completo:
            return jsonify({'error': 'Nombre completo es requerido'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            INSERT INTO proveedores (nombre_completo, empresa, telefono, correo, direccion, estado)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        cursor.execute(query, (nombre_completo, empresa, telefono, correo, direccion, estado))
        conn.commit()
        provider_id = cursor.lastrowid
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'id_proveedor': provider_id,
            'message': 'Proveedor creado exitosamente'
        }), 201
    except Exception as e:
        print(f"Error creando proveedor: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/providers/<int:provider_id>', methods=['PUT'])
def update_provider(provider_id):
    try:
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM proveedores WHERE id_proveedor = %s", (provider_id,))
        provider = cursor.fetchone()
        
        if not provider:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Proveedor no encontrado'}), 404
        
        query = """
            UPDATE proveedores
            SET nombre_completo = %s, empresa = %s, telefono = %s, correo = %s, direccion = %s, estado = %s
            WHERE id_proveedor = %s
        """
        cursor.execute(query, (
            data.get('nombre_completo', provider['nombre_completo']),
            data.get('empresa', provider['empresa']),
            data.get('telefono', provider['telefono']),
            data.get('correo', provider['correo']),
            data.get('direccion', provider['direccion']),
            data.get('estado', provider['estado']),
            provider_id
        ))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Proveedor actualizado exitosamente'
        })
    except Exception as e:
        print(f"Error actualizando proveedor: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/providers/<int:provider_id>', methods=['DELETE'])
def delete_provider(provider_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM proveedores WHERE id_proveedor = %s", (provider_id,))
        provider = cursor.fetchone()
        
        if not provider:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Proveedor no encontrado'}), 404
        
        cursor.execute("DELETE FROM proveedores WHERE id_proveedor = %s", (provider_id,))
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Proveedor eliminado exitosamente'
        })
    except Exception as e:
        print(f"Error eliminando proveedor: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== CLIENTES CRUD ==========

@app.route('/api/customers', methods=['GET'])
def get_customers():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = "SELECT * FROM clientes ORDER BY nombre_completo ASC"
        cursor.execute(query)
        customers = cursor.fetchall()
        cursor.close()
        conn.close()
        return jsonify(customers)
    except Exception as e:
        print(f"Error obteniendo clientes: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/customers', methods=['POST'])
def create_customer():
    try:
        data = request.get_json()
        id_cliente = data.get('id_cliente')
        nombre_completo = data.get('nombre_completo')
        telefono = data.get('telefono', '')
        correo = data.get('correo', '')
        direccion = data.get('direccion', '')
        estado = data.get('estado', 'Activo')
        
        if not id_cliente:
            return jsonify({'error': 'ID de cliente es requerido'}), 400
        
        if not nombre_completo:
            return jsonify({'error': 'Nombre completo es requerido'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT id_cliente FROM clientes WHERE id_cliente = %s", (id_cliente,))
        existing = cursor.fetchone()
        
        if existing:
            cursor.close()
            conn.close()
            return jsonify({'error': f'El ID {id_cliente} ya existe'}), 400
        
        query = """
            INSERT INTO clientes (id_cliente, nombre_completo, telefono, correo, direccion, estado)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        cursor.execute(query, (id_cliente, nombre_completo, telefono, correo, direccion, estado))
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'id_cliente': id_cliente,
            'message': 'Cliente creado exitosamente'
        }), 201
    except Exception as e:
        print(f"Error creando cliente: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/customers/<customer_id>', methods=['PUT'])
def update_customer(customer_id):
    try:
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM clientes WHERE id_cliente = %s", (customer_id,))
        customer = cursor.fetchone()
        
        if not customer:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Cliente no encontrado'}), 404
        
        query = """
            UPDATE clientes
            SET nombre_completo = %s, telefono = %s, correo = %s, direccion = %s, estado = %s
            WHERE id_cliente = %s
        """
        cursor.execute(query, (
            data.get('nombre_completo', customer['nombre_completo']),
            data.get('telefono', customer['telefono']),
            data.get('correo', customer['correo']),
            data.get('direccion', customer['direccion']),
            data.get('estado', customer['estado']),
            customer_id
        ))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Cliente actualizado exitosamente'
        })
    except Exception as e:
        print(f"Error actualizando cliente: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== 🔒 VENTAS CRUD CON FILTRO DE SEDE ==========

@app.route('/api/sales', methods=['GET'])
def get_sales():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                v.*, c.nombre_completo as cliente, u.nombre_completo as vendedor,
                s.nombre_sede,
                (SELECT COUNT(*) FROM detalles_venta WHERE id_venta = v.id_venta) as items_count
            FROM ventas v
            LEFT JOIN clientes c ON v.id_cliente = c.id_cliente
            JOIN usuarios u ON v.id_usuario = u.id_usuario
            JOIN sedes s ON v.id_sede = s.id_sede
            WHERE 1=1
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND v.id_sede = {user['id_sede']}"
        
        query += " ORDER BY v.fecha_venta DESC LIMIT 200"
        
        cursor.execute(query)
        sales = cursor.fetchall()
        
        for sale in sales:
            if 'fecha_venta' in sale and sale['fecha_venta']:
                sale['fecha_venta'] = format_datetime(sale['fecha_venta'])
            if 'fecha_actualizacion' in sale and sale['fecha_actualizacion']:
                sale['fecha_actualizacion'] = format_datetime(sale['fecha_actualizacion'])
        
        cursor.close()
        conn.close()
        return jsonify(sales)
    except Exception as e:
        print(f"Error obteniendo ventas: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/sales/<int:sale_id>', methods=['GET'])
def get_sale(sale_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                v.*, c.nombre_completo as cliente, c.telefono as cliente_telefono,
                u.nombre_completo as vendedor, s.nombre_sede
            FROM ventas v
            LEFT JOIN clientes c ON v.id_cliente = c.id_cliente
            JOIN usuarios u ON v.id_usuario = u.id_usuario
            JOIN sedes s ON v.id_sede = s.id_sede
            WHERE v.id_venta = %s
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND v.id_sede = {user['id_sede']}"
        
        cursor.execute(query, (sale_id,))
        sale = cursor.fetchone()
        
        if not sale:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Venta no encontrada o sin permisos'}), 404
        
        if 'fecha_venta' in sale and sale['fecha_venta']:
            sale['fecha_venta'] = format_datetime(sale['fecha_venta'])
        if 'fecha_actualizacion' in sale and sale['fecha_actualizacion']:
            sale['fecha_actualizacion'] = format_datetime(sale['fecha_actualizacion'])
        
        cursor.execute("""
            SELECT dv.*, p.nombre_producto, p.url_imagen
            FROM detalles_venta dv
            JOIN productos p ON dv.id_producto = p.id_producto
            WHERE dv.id_venta = %s
        """, (sale_id,))
        sale['detalles'] = cursor.fetchall()
        
        cursor.close()
        conn.close()
        return jsonify(sale)
    except Exception as e:
        print(f"Error obteniendo venta: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/sales', methods=['POST'])
def create_sale():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        id_cliente = data.get('id_cliente')
        id_usuario = user['id_usuario']  # Usar usuario autenticado
        id_sede = data.get('id_sede')
        items = data.get('items', [])
        metodo_pago = data.get('metodo_pago', 'Efectivo')
        notas = data.get('notas', '')
        
        # 🔒 Empleados solo pueden crear ventas en su sede
        if user['id_rol'] == 3:
            if id_sede != user['id_sede']:
                return jsonify({'error': 'No puede crear ventas en otras sedes'}), 403
        
        if not id_sede:
            return jsonify({'error': 'Debe seleccionar una sede'}), 400
        
        if not items or len(items) == 0:
            return jsonify({'error': 'Debe agregar al menos un producto'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        total = sum(float(item['cantidad']) * float(item['precio_unitario']) for item in items)
        
        cursor.execute("""
            INSERT INTO ventas (id_cliente, id_usuario, id_sede, total, metodo_pago, estado, notas)
            VALUES (%s, %s, %s, %s, %s, 'Completada', %s)
        """, (id_cliente, id_usuario, id_sede, total, metodo_pago, notas))
        
        id_venta = cursor.lastrowid
        
        for item in items:
            id_producto = int(item['id_producto'])
            cantidad = int(item['cantidad'])
            precio_unitario = float(item['precio_unitario'])
            subtotal = cantidad * precio_unitario
            
            cursor.execute("""
                INSERT INTO detalles_venta (id_venta, id_producto, cantidad, precio_unitario, subtotal)
                VALUES (%s, %s, %s, %s, %s)
            """, (id_venta, id_producto, cantidad, precio_unitario, subtotal))
            
            cursor.execute("""
                SELECT * FROM inventario 
                WHERE id_producto = %s AND id_sede = %s
            """, (id_producto, id_sede))
            
            inventario = cursor.fetchone()
            
            if not inventario:
                conn.rollback()
                cursor.close()
                conn.close()
                return jsonify({'error': f'Producto {id_producto} no disponible en esta sede'}), 400
            
            if inventario['cantidad'] < cantidad:
                conn.rollback()
                cursor.close()
                conn.close()
                return jsonify({'error': f'Stock insuficiente del producto {id_producto}'}), 400
            
            cantidad_anterior = inventario['cantidad']
            cantidad_nueva = cantidad_anterior - cantidad
            
            cursor.execute("""
                UPDATE inventario 
                SET cantidad = %s 
                WHERE id_inventario = %s
            """, (cantidad_nueva, inventario['id_inventario']))
            
            cursor.execute("""
                INSERT INTO movimientos_inventario 
                (id_inventario, tipo_movimiento, cantidad, cantidad_anterior, cantidad_nueva, motivo, id_usuario)
                VALUES (%s, 'Salida', %s, %s, %s, %s, %s)
            """, (inventario['id_inventario'], cantidad, cantidad_anterior, cantidad_nueva, f'Venta #{id_venta}', id_usuario))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'id_venta': id_venta,
            'message': 'Venta registrada exitosamente'
        }), 201
    except Exception as e:
        print(f"Error creando venta: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/sales/<int:sale_id>', methods=['PUT'])
def update_sale(sale_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM ventas WHERE id_venta = %s", (sale_id,))
        sale = cursor.fetchone()
        
        if not sale:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Venta no encontrada'}), 404
        
        # 🔒 Empleados solo pueden editar ventas de su sede
        if user['id_rol'] == 3:
            if sale['id_sede'] != user['id_sede']:
                cursor.close()
                conn.close()
                return jsonify({'error': 'No puede editar ventas de otras sedes'}), 403
        
        nuevo_estado = data.get('estado', sale['estado'])
        nuevas_notas = data.get('notas', sale['notas'])
        
        cursor.execute("""
            UPDATE ventas
            SET estado = %s, notas = %s
            WHERE id_venta = %s
        """, (nuevo_estado, nuevas_notas, sale_id))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Venta actualizada exitosamente'
        })
    except Exception as e:
        print(f"Error actualizando venta: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/sales/<int:sale_id>/cancel', methods=['POST'])
def cancel_sale(sale_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        id_usuario = user['id_usuario']
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT v.*, s.nombre_sede 
            FROM ventas v
            JOIN sedes s ON v.id_sede = s.id_sede
            WHERE v.id_venta = %s
        """
        
        # 🔒 Empleados solo pueden cancelar ventas de su sede
        if user['id_rol'] == 3:
            query += f" AND v.id_sede = {user['id_sede']}"
        
        cursor.execute(query, (sale_id,))
        venta = cursor.fetchone()
        
        if not venta:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Venta no encontrada o sin permisos'}), 404
        
        if venta['estado'] == 'Cancelada':
            cursor.close()
            conn.close()
            return jsonify({'error': 'Esta venta ya está cancelada'}), 400
        
        id_sede = venta['id_sede']
        
        cursor.execute("SELECT * FROM detalles_venta WHERE id_venta = %s", (sale_id,))
        detalles = cursor.fetchall()
        
        for detalle in detalles:
            cursor.execute("""
                SELECT * FROM inventario 
                WHERE id_producto = %s AND id_sede = %s
            """, (detalle['id_producto'], id_sede))
            
            inventario = cursor.fetchone()
            
            if inventario:
                cantidad_anterior = inventario['cantidad']
                cantidad_nueva = cantidad_anterior + detalle['cantidad']
                
                cursor.execute("""
                    UPDATE inventario 
                    SET cantidad = %s 
                    WHERE id_inventario = %s
                """, (cantidad_nueva, inventario['id_inventario']))
                
                cursor.execute("""
                    INSERT INTO movimientos_inventario 
                    (id_inventario, tipo_movimiento, cantidad, cantidad_anterior, cantidad_nueva, motivo, id_usuario)
                    VALUES (%s, 'Entrada', %s, %s, %s, %s, %s)
                """, (inventario['id_inventario'], detalle['cantidad'], cantidad_anterior, cantidad_nueva, f'Cancelación venta #{sale_id}', id_usuario))
        
        cursor.execute("""
            UPDATE ventas 
            SET estado = 'Cancelada' 
            WHERE id_venta = %s
        """, (sale_id,))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Venta cancelada y productos devueltos al inventario'
        })
    except Exception as e:
        print(f"Error cancelando venta: {e}")
        return jsonify({'error': str(e)}), 500

# ========== 🔒 PEDIDOS CRUD CON FILTRO DE SEDE ==========

@app.route('/api/orders', methods=['GET'])
def get_orders():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                p.*, c.nombre_completo as cliente, c.telefono as cliente_telefono,
                u.nombre_completo as vendedor, s.nombre_sede as sede,
                (SELECT COUNT(*) FROM detalles_pedido WHERE id_pedido = p.id_pedido) as items_count,
                DATEDIFF(p.fecha_entrega, CURDATE()) as dias_para_entrega
            FROM pedidos p
            LEFT JOIN clientes c ON p.id_cliente = c.id_cliente
            JOIN usuarios u ON p.id_usuario = u.id_usuario
            LEFT JOIN sedes s ON p.id_sede = s.id_sede
            WHERE 1=1
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND p.id_sede = {user['id_sede']}"
        
        query += " ORDER BY p.fecha_entrega ASC, p.fecha_creacion DESC LIMIT 200"
        
        cursor.execute(query)
        orders = cursor.fetchall()
        
        for order in orders:
            if 'fecha_entrega' in order and order['fecha_entrega']:
                order['fecha_entrega'] = format_date(order['fecha_entrega'])
            if 'fecha_creacion' in order and order['fecha_creacion']:
                order['fecha_creacion'] = format_datetime(order['fecha_creacion'])
            if 'fecha_actualizacion' in order and order['fecha_actualizacion']:
                order['fecha_actualizacion'] = format_datetime(order['fecha_actualizacion'])
        
        cursor.close()
        conn.close()
        return jsonify(orders)
    except Exception as e:
        print(f"Error obteniendo pedidos: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/orders/<int:order_id>', methods=['GET'])
def get_order(order_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                p.*, c.nombre_completo as cliente, c.telefono as cliente_telefono,
                c.correo as cliente_correo, c.direccion as cliente_direccion,
                u.nombre_completo as vendedor, s.nombre_sede as sede,
                s.direccion as sede_direccion, s.telefono as sede_telefono
            FROM pedidos p
            LEFT JOIN clientes c ON p.id_cliente = c.id_cliente
            JOIN usuarios u ON p.id_usuario = u.id_usuario
            LEFT JOIN sedes s ON p.id_sede = s.id_sede
            WHERE p.id_pedido = %s
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND p.id_sede = {user['id_sede']}"
        
        cursor.execute(query, (order_id,))
        order = cursor.fetchone()
        
        if not order:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Pedido no encontrado o sin permisos'}), 404
        
        if 'fecha_entrega' in order and order['fecha_entrega']:
            order['fecha_entrega'] = format_date(order['fecha_entrega'])
        if 'fecha_creacion' in order and order['fecha_creacion']:
            order['fecha_creacion'] = format_datetime(order['fecha_creacion'])
        if 'fecha_actualizacion' in order and order['fecha_actualizacion']:
            order['fecha_actualizacion'] = format_datetime(order['fecha_actualizacion'])
        
        cursor.execute("""
            SELECT dp.*, p.nombre_producto, p.url_imagen
            FROM detalles_pedido dp
            JOIN productos p ON dp.id_producto = p.id_producto
            WHERE dp.id_pedido = %s
        """, (order_id,))
        order['detalles'] = cursor.fetchall()
        
        cursor.close()
        conn.close()
        return jsonify(order)
    except Exception as e:
        print(f"Error obteniendo pedido: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/orders', methods=['POST'])
def create_order():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        id_cliente = data.get('id_cliente')
        id_usuario = user['id_usuario']
        id_sede = data.get('id_sede')
        fecha_entrega = data.get('fecha_entrega')
        direccion_entrega = data.get('direccion_entrega', '')
        productos = data.get('productos', [])
        notas = data.get('notas', '')
        
        # 🔒 Empleados solo pueden crear pedidos en su sede
        if user['id_rol'] == 3:
            if id_sede != user['id_sede']:
                return jsonify({'error': 'No puede crear pedidos en otras sedes'}), 403
        
        if not id_cliente:
            return jsonify({'error': 'Debe seleccionar un cliente'}), 400
        
        if not id_sede:
            return jsonify({'error': 'Debe seleccionar una sede'}), 400
        
        if not fecha_entrega:
            return jsonify({'error': 'Debe especificar fecha de entrega'}), 400
        
        if not productos or len(productos) == 0:
            return jsonify({'error': 'Debe agregar al menos un producto'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        total = sum(float(p['cantidad']) * float(p['precio_unitario']) for p in productos)
        
        cursor.execute("""
            INSERT INTO pedidos (id_cliente, id_usuario, id_sede, fecha_entrega, direccion_entrega, total, estado, notas)
            VALUES (%s, %s, %s, %s, %s, %s, 'Pendiente', %s)
        """, (id_cliente, id_usuario, id_sede, fecha_entrega, direccion_entrega, total, notas))
        
        id_pedido = cursor.lastrowid
        
        for producto in productos:
            id_producto = int(producto['id_producto'])
            cantidad = int(producto['cantidad'])
            precio_unitario = float(producto['precio_unitario'])
            subtotal = cantidad * precio_unitario
            
            cursor.execute("""
                INSERT INTO detalles_pedido (id_pedido, id_producto, cantidad, precio_unitario, subtotal)
                VALUES (%s, %s, %s, %s, %s)
            """, (id_pedido, id_producto, cantidad, precio_unitario, subtotal))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'id_pedido': id_pedido,
            'total': total,
            'message': 'Pedido registrado exitosamente'
        }), 201
    except Exception as e:
        print(f"Error creando pedido: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/orders/<int:order_id>', methods=['PUT'])
def update_order(order_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM pedidos WHERE id_pedido = %s", (order_id,))
        order = cursor.fetchone()
        
        if not order:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Pedido no encontrado'}), 404
        
        # 🔒 Empleados solo pueden editar pedidos de su sede
        if user['id_rol'] == 3:
            if order['id_sede'] != user['id_sede']:
                cursor.close()
                conn.close()
                return jsonify({'error': 'No puede editar pedidos de otras sedes'}), 403
        
        nuevo_estado = data.get('estado', order['estado'])
        nueva_fecha = data.get('fecha_entrega', order['fecha_entrega'])
        nueva_direccion = data.get('direccion_entrega', order.get('direccion_entrega', ''))
        nuevas_notas = data.get('notas', order['notas'])
        
        cursor.execute("""
            UPDATE pedidos
            SET estado = %s, fecha_entrega = %s, direccion_entrega = %s, notas = %s
            WHERE id_pedido = %s
        """, (nuevo_estado, nueva_fecha, nueva_direccion, nuevas_notas, order_id))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Pedido actualizado exitosamente'
        })
    except Exception as e:
        print(f"Error actualizando pedido: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/orders/<int:order_id>/complete', methods=['POST'])
def complete_order(order_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        id_usuario = user['id_usuario']
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM pedidos WHERE id_pedido = %s", (order_id,))
        pedido = cursor.fetchone()
        
        if not pedido:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Pedido no encontrado'}), 404
        
        # 🔒 Empleados solo pueden completar pedidos de su sede
        if user['id_rol'] == 3:
            if pedido['id_sede'] != user['id_sede']:
                cursor.close()
                conn.close()
                return jsonify({'error': 'No puede completar pedidos de otras sedes'}), 403
        
        if pedido['estado'] == 'Completado':
            cursor.close()
            conn.close()
            return jsonify({'error': 'Este pedido ya está completado'}), 400
        
        if pedido['estado'] == 'Cancelado':
            cursor.close()
            conn.close()
            return jsonify({'error': 'No se puede completar un pedido cancelado'}), 400
        
        id_sede = pedido['id_sede']
        
        if not id_sede:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Este pedido no tiene sede asignada'}), 400
        
        cursor.execute("SELECT * FROM detalles_pedido WHERE id_pedido = %s", (order_id,))
        detalles = cursor.fetchall()
        
        for detalle in detalles:
            id_producto = detalle['id_producto']
            cantidad = detalle['cantidad']
            
            cursor.execute("""
                SELECT i.*, p.nombre_producto, s.nombre_sede
                FROM inventario i
                JOIN productos p ON i.id_producto = p.id_producto
                JOIN sedes s ON i.id_sede = s.id_sede
                WHERE i.id_producto = %s AND i.id_sede = %s
            """, (id_producto, id_sede))
            
            inventario = cursor.fetchone()
            
            if not inventario:
                conn.rollback()
                cursor.close()
                conn.close()
                return jsonify({'error': f'Producto {id_producto} no disponible en esta sede'}), 400
            
            if inventario['cantidad'] < cantidad:
                conn.rollback()
                cursor.close()
                conn.close()
                return jsonify({
                    'error': f'Stock insuficiente para {inventario["nombre_producto"]}. Disponible: {inventario["cantidad"]}, Solicitado: {cantidad}'
                }), 400
            
            cantidad_anterior = inventario['cantidad']
            cantidad_nueva = cantidad_anterior - cantidad
            
            cursor.execute("""
                UPDATE inventario
                SET cantidad = %s
                WHERE id_inventario = %s
            """, (cantidad_nueva, inventario['id_inventario']))
            
            cursor.execute("""
                INSERT INTO movimientos_inventario
                (id_inventario, tipo_movimiento, cantidad, cantidad_anterior, cantidad_nueva,
                 motivo, id_usuario, nombre_producto_snapshot, nombre_sede_snapshot)
                VALUES (%s, 'Salida', %s, %s, %s, %s, %s, %s, %s)
            """, (
                inventario['id_inventario'],
                cantidad,
                cantidad_anterior,
                cantidad_nueva,
                f'Pedido #{order_id} completado',
                id_usuario,
                inventario['nombre_producto'],
                inventario['nombre_sede']
            ))
        
        cursor.execute("""
            UPDATE pedidos
            SET estado = 'Completado'
            WHERE id_pedido = %s
        """, (order_id,))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Pedido completado y productos descontados del inventario'
        }), 200
    except Exception as e:
        print(f"Error completando pedido: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/orders/<int:order_id>/cancel', methods=['POST'])
def cancel_order(order_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM pedidos WHERE id_pedido = %s", (order_id,))
        pedido = cursor.fetchone()
        
        if not pedido:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Pedido no encontrado'}), 404
        
        # 🔒 Empleados solo pueden cancelar pedidos de su sede
        if user['id_rol'] == 3:
            if pedido['id_sede'] != user['id_sede']:
                cursor.close()
                conn.close()
                return jsonify({'error': 'No puede cancelar pedidos de otras sedes'}), 403
        
        if pedido['estado'] == 'Cancelado':
            cursor.close()
            conn.close()
            return jsonify({'error': 'Este pedido ya está cancelado'}), 400
        
        if pedido['estado'] == 'Completado':
            cursor.close()
            conn.close()
            return jsonify({'error': 'No se puede cancelar un pedido completado'}), 400
        
        cursor.execute("""
            UPDATE pedidos
            SET estado = 'Cancelado'
            WHERE id_pedido = %s
        """, (order_id,))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Pedido cancelado exitosamente'
        }), 200
    except Exception as e:
        print(f"Error cancelando pedido: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== 🔒 CITAS CRUD CON FILTRO DE SEDE ==========

@app.route('/api/appointments', methods=['GET'])
def get_appointments():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                c.id_cita, c.id_cliente, c.id_sede, c.id_usuario, c.fecha_cita,
                TIME_FORMAT(c.hora_cita, '%H:%i:%s') as hora_cita,
                c.tipo_cita, c.estado, c.titulo, c.descripcion,
                c.fecha_creacion, c.fecha_actualizacion, c.fecha_cancelacion, c.motivo_cancelacion,
                cl.nombre_completo as cliente, cl.telefono as cliente_telefono,
                u.nombre_completo as vendedor, s.nombre_sede as sede
            FROM citas c
            LEFT JOIN clientes cl ON c.id_cliente = cl.id_cliente
            JOIN usuarios u ON c.id_usuario = u.id_usuario
            LEFT JOIN sedes s ON c.id_sede = s.id_sede
            WHERE 1=1
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND c.id_sede = {user['id_sede']}"
        
        query += " ORDER BY c.fecha_cita ASC, c.hora_cita ASC LIMIT 500"
        
        cursor.execute(query)
        appointments = cursor.fetchall()
        
        for appointment in appointments:
            if 'fecha_cita' in appointment and appointment['fecha_cita']:
                appointment['fecha_cita'] = format_date(appointment['fecha_cita'])
            if 'fecha_creacion' in appointment and appointment['fecha_creacion']:
                appointment['fecha_creacion'] = format_datetime(appointment['fecha_creacion'])
            if 'fecha_actualizacion' in appointment and appointment['fecha_actualizacion']:
                appointment['fecha_actualizacion'] = format_datetime(appointment['fecha_actualizacion'])
            if 'fecha_cancelacion' in appointment and appointment['fecha_cancelacion']:
                appointment['fecha_cancelacion'] = format_datetime(appointment['fecha_cancelacion'])
        
        cursor.close()
        conn.close()
        return jsonify(appointments)
    except Exception as e:
        print(f"Error obteniendo citas: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/appointments/<int:appointment_id>', methods=['GET'])
def get_appointment(appointment_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                c.*, cl.nombre_completo as cliente, cl.telefono as cliente_telefono,
                cl.correo as cliente_correo, cl.direccion as cliente_direccion,
                s.nombre_sede as sede, s.direccion as sede_direccion, s.telefono as sede_telefono,
                u.nombre_completo as registrado_por
            FROM citas c
            LEFT JOIN clientes cl ON c.id_cliente = cl.id_cliente
            LEFT JOIN sedes s ON c.id_sede = s.id_sede
            JOIN usuarios u ON c.id_usuario = u.id_usuario
            WHERE c.id_cita = %s
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND c.id_sede = {user['id_sede']}"
        
        cursor.execute(query, (appointment_id,))
        appointment = cursor.fetchone()
        
        if not appointment:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Cita no encontrada o sin permisos'}), 404
        
        if 'fecha_cita' in appointment and appointment['fecha_cita']:
            appointment['fecha_cita'] = format_date(appointment['fecha_cita'])
        if 'fecha_creacion' in appointment and appointment['fecha_creacion']:
            appointment['fecha_creacion'] = format_datetime(appointment['fecha_creacion'])
        if 'fecha_actualizacion' in appointment and appointment['fecha_actualizacion']:
            appointment['fecha_actualizacion'] = format_datetime(appointment['fecha_actualizacion'])
        if 'fecha_cancelacion' in appointment and appointment['fecha_cancelacion']:
            appointment['fecha_cancelacion'] = format_datetime(appointment['fecha_cancelacion'])
        
        cursor.execute("""
            SELECT h.*, u.nombre_completo as usuario_cambio
            FROM historial_citas h
            JOIN usuarios u ON h.id_usuario = u.id_usuario
            WHERE h.id_cita = %s
            ORDER BY h.fecha_cambio DESC
        """, (appointment_id,))
        historial = cursor.fetchall()
        
        for h in historial:
            if 'fecha_cambio' in h and h['fecha_cambio']:
                h['fecha_cambio'] = format_datetime(h['fecha_cambio'])
        
        appointment['historial'] = historial
        
        cursor.close()
        conn.close()
        return jsonify(appointment)
    except Exception as e:
        print(f"Error obteniendo cita: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/appointments', methods=['POST'])
def create_appointment():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        id_cliente = data.get('id_cliente')
        id_sede = data.get('id_sede')
        id_usuario = user['id_usuario']
        fecha_cita = data.get('fecha_cita')
        hora_cita = data.get('hora_cita')
        tipo_cita = data.get('tipo_cita', 'Personalizada')
        titulo = data.get('titulo')
        descripcion = data.get('descripcion', '')
        
        # 🔒 Empleados solo pueden crear citas en su sede
        if user['id_rol'] == 3:
            if id_sede != user['id_sede']:
                return jsonify({'error': 'No puede crear citas en otras sedes'}), 403
        
        if not id_cliente:
            return jsonify({'error': 'Debe seleccionar un cliente'}), 400
        
        if not id_sede:
            return jsonify({'error': 'Debe seleccionar una sede'}), 400
        
        if not fecha_cita or not hora_cita:
            return jsonify({'error': 'Debe especificar fecha y hora de la cita'}), 400
        
        if not titulo:
            return jsonify({'error': 'Debe especificar el título de la cita'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT id_cita FROM citas
            WHERE id_sede = %s AND fecha_cita = %s AND hora_cita = %s AND estado != 'Cancelada'
        """, (id_sede, fecha_cita, hora_cita))
        existing = cursor.fetchone()
        
        if existing:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Ya existe una cita programada en esa sede, fecha y hora'}), 400
        
        cursor.execute("""
            INSERT INTO citas (id_cliente, id_sede, id_usuario, fecha_cita, hora_cita, tipo_cita, estado, titulo, descripcion)
            VALUES (%s, %s, %s, %s, %s, %s, 'Programada', %s, %s)
        """, (id_cliente, id_sede, id_usuario, fecha_cita, hora_cita, tipo_cita, titulo, descripcion))
        
        id_cita = cursor.lastrowid
        
        cursor.execute("""
            INSERT INTO historial_citas (id_cita, estado_anterior, estado_nuevo, id_usuario, comentarios)
            VALUES (%s, NULL, 'Programada', %s, 'Cita creada')
        """, (id_cita, id_usuario))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'id_cita': id_cita,
            'message': 'Cita registrada exitosamente'
        }), 201
    except Exception as e:
        print(f"Error creando cita: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/appointments/<int:appointment_id>', methods=['PUT'])
def update_appointment(appointment_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        id_usuario = user['id_usuario']
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM citas WHERE id_cita = %s", (appointment_id,))
        appointment = cursor.fetchone()
        
        if not appointment:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Cita no encontrada'}), 404
        
        # 🔒 Empleados solo pueden editar citas de su sede
        if user['id_rol'] == 3:
            if appointment['id_sede'] != user['id_sede']:
                cursor.close()
                conn.close()
                return jsonify({'error': 'No puede editar citas de otras sedes'}), 403
        
        estado_anterior = appointment['estado']
        fecha_cita = data.get('fecha_cita', appointment['fecha_cita'])
        hora_cita = data.get('hora_cita', appointment['hora_cita'])
        tipo_cita = data.get('tipo_cita', appointment['tipo_cita'])
        titulo = data.get('titulo', appointment['titulo'])
        descripcion = data.get('descripcion', appointment['descripcion'])
        estado = data.get('estado', appointment['estado'])
        comentarios = data.get('comentarios', '')
        
        if estado == 'Cancelada' and estado_anterior != 'Cancelada':
            motivo_cancelacion = data.get('motivo_cancelacion', 'Sin motivo especificado')
            cursor.execute("""
                UPDATE citas
                SET fecha_cita = %s, hora_cita = %s, tipo_cita = %s, titulo = %s, descripcion = %s,
                    estado = %s, fecha_cancelacion = NOW(), motivo_cancelacion = %s
                WHERE id_cita = %s
            """, (fecha_cita, hora_cita, tipo_cita, titulo, descripcion, estado, motivo_cancelacion, appointment_id))
        else:
            cursor.execute("""
                UPDATE citas
                SET fecha_cita = %s, hora_cita = %s, tipo_cita = %s, titulo = %s, descripcion = %s, estado = %s
                WHERE id_cita = %s
            """, (fecha_cita, hora_cita, tipo_cita, titulo, descripcion, estado, appointment_id))
        
        if estado != estado_anterior:
            cursor.execute("""
                INSERT INTO historial_citas (id_cita, estado_anterior, estado_nuevo, id_usuario, comentarios)
                VALUES (%s, %s, %s, %s, %s)
            """, (appointment_id, estado_anterior, estado, id_usuario, comentarios))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Cita actualizada exitosamente'
        })
    except Exception as e:
        print(f"Error actualizando cita: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/appointments/<int:appointment_id>', methods=['DELETE'])
def delete_appointment(appointment_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        data = request.get_json()
        id_usuario = user['id_usuario']
        motivo = data.get('motivo', 'Eliminada por el usuario')
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM citas WHERE id_cita = %s", (appointment_id,))
        appointment = cursor.fetchone()
        
        if not appointment:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Cita no encontrada'}), 404
        
        # 🔒 Empleados solo pueden eliminar citas de su sede
        if user['id_rol'] == 3:
            if appointment['id_sede'] != user['id_sede']:
                cursor.close()
                conn.close()
                return jsonify({'error': 'No puede eliminar citas de otras sedes'}), 403
        
        estado_anterior = appointment['estado']
        
        cursor.execute("""
            UPDATE citas
            SET estado = 'Cancelada', fecha_cancelacion = NOW(), motivo_cancelacion = %s
            WHERE id_cita = %s
        """, (motivo, appointment_id))
        
        cursor.execute("""
            INSERT INTO historial_citas (id_cita, estado_anterior, estado_nuevo, id_usuario, comentarios)
            VALUES (%s, %s, 'Cancelada', %s, %s)
        """, (appointment_id, estado_anterior, id_usuario, motivo))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Cita cancelada exitosamente'
        })
    except Exception as e:
        print(f"Error eliminando cita: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/appointments/reminders', methods=['GET'])
def get_appointment_reminders():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                c.id_cita, c.id_cliente, c.id_sede, c.fecha_cita, c.hora_cita,
                c.tipo_cita, c.estado, c.titulo,
                cl.nombre_completo as cliente, cl.telefono as cliente_telefono,
                s.nombre_sede as sede
            FROM citas c
            LEFT JOIN clientes cl ON c.id_cliente = cl.id_cliente
            LEFT JOIN sedes s ON c.id_sede = s.id_sede
            WHERE c.estado IN ('Programada', 'Confirmada')
            AND c.fecha_cita <= DATE_ADD(CURDATE(), INTERVAL 3 DAY)
            AND c.fecha_cita >= CURDATE()
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND c.id_sede = {user['id_sede']}"
        
        query += " ORDER BY c.fecha_cita ASC, c.hora_cita ASC"
        
        cursor.execute(query)
        reminders = cursor.fetchall()
        
        for reminder in reminders:
            if 'fecha_cita' in reminder and reminder['fecha_cita']:
                reminder['fecha_cita'] = format_date(reminder['fecha_cita'])
        
        cursor.close()
        conn.close()
        return jsonify(reminders)
    except Exception as e:
        print(f"Error obteniendo recordatorios: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== ALERTAS/DASHBOARD ==========

def get_utc_now():
    return datetime.now(timezone.utc)

def get_utc_today():
    return get_utc_now().date()

def calculate_days_remaining(target_date):
    today_utc = get_utc_today()
    
    if isinstance(target_date, str):
        target = datetime.strptime(target_date, '%Y-%m-%d').date()
    elif isinstance(target_date, datetime):
        target = target_date.date()
    else:
        target = target_date
    
    delta = (target - today_utc).days
    return delta

@app.route('/api/alerts/upcoming-appointments', methods=['GET'])
def get_upcoming_appointments():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        today_utc = get_utc_today()
        fecha_limite = today_utc + timedelta(days=7)
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                c.id_cita, c.titulo, c.fecha_cita,
                TIME_FORMAT(c.hora_cita, '%H:%i') as hora_cita,
                c.estado, c.tipo_cita,
                cl.nombre_completo as cliente, cl.telefono as cliente_telefono,
                s.nombre_sede as sede
            FROM citas c
            LEFT JOIN clientes cl ON c.id_cliente = cl.id_cliente
            LEFT JOIN sedes s ON c.id_sede = s.id_sede
            WHERE c.estado = 'Programada'
            AND c.fecha_cita BETWEEN %s AND %s
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND c.id_sede = {user['id_sede']}"
        
        query += " ORDER BY c.fecha_cita ASC, c.hora_cita ASC LIMIT 10"
        
        cursor.execute(query, (today_utc, fecha_limite))
        appointments = cursor.fetchall()
        
        for apt in appointments:
            apt['dias_restantes'] = calculate_days_remaining(apt['fecha_cita'])
        
        cursor.close()
        conn.close()
        return jsonify(appointments)
    except Exception as e:
        print(f"Error obteniendo citas próximas: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/alerts/upcoming-orders', methods=['GET'])
def get_upcoming_orders():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        today_utc = get_utc_today()
        fecha_limite = today_utc + timedelta(days=7)
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                p.id_pedido, p.fecha_entrega,
                COALESCE(p.direccion_entrega, 'Sin dirección especificada') as direccion_entrega,
                p.estado, p.total,
                cl.nombre_completo as cliente, cl.telefono as cliente_telefono,
                s.nombre_sede as sede,
                (SELECT COUNT(*) FROM detalles_pedido WHERE id_pedido = p.id_pedido) as items_count
            FROM pedidos p
            LEFT JOIN clientes cl ON p.id_cliente = cl.id_cliente
            LEFT JOIN sedes s ON p.id_sede = s.id_sede
            WHERE p.estado IN ('Pendiente', 'En_Proceso')
            AND p.fecha_entrega IS NOT NULL
            AND p.fecha_entrega BETWEEN %s AND %s
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND p.id_sede = {user['id_sede']}"
        
        query += " ORDER BY p.fecha_entrega ASC LIMIT 10"
        
        cursor.execute(query, (today_utc, fecha_limite))
        orders = cursor.fetchall()
        
        for order in orders:
            order['dias_restantes'] = calculate_days_remaining(order['fecha_entrega'])
            order['titulo'] = f"Pedido #{order['id_pedido']}"
        
        cursor.close()
        conn.close()
        return jsonify(orders)
    except Exception as e:
        print(f"Error obteniendo pedidos próximos: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/alerts/summary', methods=['GET'])
def get_alerts_summary():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        today_utc = get_utc_today()
        fecha_limite = today_utc + timedelta(days=7)
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Contar citas próximas
        query1 = """
            SELECT COUNT(*) as count
            FROM citas
            WHERE estado = 'Programada'
            AND fecha_cita BETWEEN %s AND %s
        """
        
        if user['id_rol'] == 3:
            query1 += f" AND id_sede = {user['id_sede']}"
        
        cursor.execute(query1, (today_utc, fecha_limite))
        upcoming_appointments = cursor.fetchone()['count']
        
        # Contar productos con bajo stock
        query2 = """
            SELECT COUNT(*) as count
            FROM inventario i
            JOIN productos p ON i.id_producto = p.id_producto
            WHERE i.cantidad <= i.stock_minimo
            AND p.estado IN ('Activo', 'Disponible')
        """
        
        if user['id_rol'] == 3:
            query2 += f" AND i.id_sede = {user['id_sede']}"
        
        cursor.execute(query2)
        low_stock_count = cursor.fetchone()['count']
        
        # Contar pedidos próximos
        query3 = """
            SELECT COUNT(*) as count
            FROM pedidos
            WHERE estado IN ('Pendiente', 'En_Proceso')
            AND fecha_entrega BETWEEN %s AND %s
        """
        
        if user['id_rol'] == 3:
            query3 += f" AND id_sede = {user['id_sede']}"
        
        cursor.execute(query3, (today_utc, fecha_limite))
        upcoming_orders = cursor.fetchone()['count']
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'upcoming_appointments': upcoming_appointments,
            'low_stock': low_stock_count,
            'upcoming_orders': upcoming_orders
        })
    except Exception as e:
        print(f"Error obteniendo resumen de alertas: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/alerts/low-stock', methods=['GET'])
def get_low_stock():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': 'No autenticado'}), 401
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT
                i.id_inventario, p.nombre_producto, p.url_imagen,
                s.nombre_sede as sede, i.cantidad as stock_actual, i.stock_minimo,
                (i.stock_minimo - i.cantidad) as faltante
            FROM inventario i
            JOIN productos p ON i.id_producto = p.id_producto
            JOIN sedes s ON i.id_sede = s.id_sede
            WHERE i.cantidad <= i.stock_minimo
            AND p.estado = 'Disponible'
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND i.id_sede = {user['id_sede']}"
        
        query += " ORDER BY faltante DESC, i.cantidad ASC LIMIT 20"
        
        cursor.execute(query)
        low_stock = cursor.fetchall()
        cursor.close()
        conn.close()
        
        return jsonify(low_stock)
    except Exception as e:
        print(f"Error obteniendo productos con bajo stock: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== SERVIR IMÁGENES ==========

@app.route('/api/images/<filename>')
def get_image(filename):
    try:
        return send_from_directory(UPLOAD_FOLDER, filename)
    except FileNotFoundError:
        return jsonify({'error': 'Imagen no encontrada'}), 404
    

# ========== 📊 ANALYTICS ENDPOINTS ==========

@app.route('/api/analytics/sales-by-month', methods=['GET'])
def get_sales_by_month():
    """Ventas por mes - últimos 12 meses"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT 
                DATE_FORMAT(fecha_venta, '%%Y-%%m') as mes,
                YEAR(fecha_venta) as anio,
                MONTH(fecha_venta) as mes_num,
                COUNT(*) as total_ventas,
                SUM(total) as ingresos_totales
            FROM ventas
            WHERE estado = 'Completada'
                AND fecha_venta >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND id_sede = {user['id_sede']}"
        
        query += " GROUP BY DATE_FORMAT(fecha_venta, '%%Y-%%m'), YEAR(fecha_venta), MONTH(fecha_venta) ORDER BY mes ASC"
        
        cursor.execute(query)
        results = cursor.fetchall()
        
        # Convertir Decimal a float y agregar mes_label en español
        meses_es = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
        
        for row in results:
            if row['ingresos_totales']:
                row['ingresos_totales'] = float(row['ingresos_totales'])
            
            # Crear mes_label en español
            mes_nombre = meses_es[row['mes_num'] - 1]
            row['mes_label'] = f"{mes_nombre} {row['anio']}"
        
        cursor.close()
        conn.close()
        
        return jsonify(results)
    except Exception as e:
        print(f"Error obteniendo ventas por mes: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/analytics/top-products', methods=['GET'])
def get_top_products():
    """Top productos más vendidos con análisis de costos"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        sede_filter = f"WHERE v.id_sede = {user['id_sede']}" if user['id_rol'] == 3 else ""
        
        query = f"""
            SELECT 
                p.nombre_producto,
                SUM(dv.cantidad) as cantidad_vendida,
                SUM(dv.subtotal) as ingresos_generados,
                p.precio_compra,
                p.precio as precio_venta,
                SUM(dv.cantidad * (p.precio - COALESCE(p.precio_compra, 0))) as ganancia_total,
                AVG(p.margen_ganancia) as margen_promedio
            FROM detalles_venta dv
            JOIN productos p ON dv.id_producto = p.id_producto
            JOIN ventas v ON dv.id_venta = v.id_venta
            {sede_filter}
            GROUP BY p.id_producto, p.nombre_producto
            ORDER BY ganancia_total DESC
            LIMIT 10
        """
        
        cursor.execute(query)
        top_products = cursor.fetchall()
        cursor.close()
        conn.close()
        
        return jsonify(top_products), 200
        
    except Exception as e:
        print(f"Error obteniendo top productos: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/analytics/sales-by-location', methods=['GET'])
def get_sales_by_location():
    """Ventas por sede"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT 
                s.nombre_sede,
                COUNT(v.id_venta) as total_ventas,
                SUM(v.total) as ingresos_totales
            FROM ventas v
            JOIN sedes s ON v.id_sede = s.id_sede
            WHERE v.estado = 'Completada'
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND v.id_sede = {user['id_sede']}"
        
        query += " GROUP BY s.id_sede, s.nombre_sede ORDER BY ingresos_totales DESC"
        
        cursor.execute(query)
        results = cursor.fetchall()
        
        # Convertir Decimal a float
        for row in results:
            if row['ingresos_totales']:
                row['ingresos_totales'] = float(row['ingresos_totales'])
        
        cursor.close()
        conn.close()
        
        return jsonify(results)
    except Exception as e:
        print(f"Error obteniendo ventas por sede: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/analytics/orders-status', methods=['GET'])
def get_orders_status():
    """Estado de pedidos"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT 
                estado,
                COUNT(*) as cantidad
            FROM pedidos
            WHERE 1=1
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND id_sede = {user['id_sede']}"
        
        query += " GROUP BY estado"
        
        cursor.execute(query)
        results = cursor.fetchall()
        cursor.close()
        conn.close()
        
        return jsonify(results)
    except Exception as e:
        print(f"Error obteniendo estado de pedidos: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/analytics/payment-methods', methods=['GET'])
def get_payment_methods():
    """Métodos de pago"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT 
                metodo_pago,
                COUNT(*) as cantidad,
                SUM(total) as total_ingresos
            FROM ventas
            WHERE estado = 'Completada'
        """
        
        # 🔒 Filtrar por sede si es empleado
        if user['id_rol'] == 3:
            query += f" AND id_sede = {user['id_sede']}"
        
        query += " GROUP BY metodo_pago ORDER BY total_ingresos DESC"
        
        cursor.execute(query)
        results = cursor.fetchall()
        
        # Convertir Decimal a float
        for row in results:
            if row['total_ingresos']:
                row['total_ingresos'] = float(row['total_ingresos'])
        
        cursor.close()
        conn.close()
        
        return jsonify(results)
    except Exception as e:
        print(f"Error obteniendo métodos de pago: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/analytics/summary', methods=['GET'])
def get_analytics_summary():
    """KPIs resumen para el dashboard"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Total ventas del mes
        query_ventas = """
            SELECT 
                COUNT(*) as total_ventas,
                COALESCE(SUM(total), 0) as ingresos_mes
            FROM ventas
            WHERE estado = 'Completada'
                AND MONTH(fecha_venta) = MONTH(CURDATE())
                AND YEAR(fecha_venta) = YEAR(CURDATE())
        """
        
        if user['id_rol'] == 3:
            query_ventas += f" AND id_sede = {user['id_sede']}"
        
        cursor.execute(query_ventas)
        ventas = cursor.fetchone()
        
        # Total pedidos activos
        query_pedidos = """
            SELECT COUNT(*) as pedidos_activos
            FROM pedidos
            WHERE estado IN ('Pendiente', 'En_Proceso')
        """
        
        if user['id_rol'] == 3:
            query_pedidos += f" AND id_sede = {user['id_sede']}"
        
        cursor.execute(query_pedidos)
        pedidos = cursor.fetchone()
        
        # Total productos bajo stock
        query_stock = """
            SELECT COUNT(*) as productos_bajo_stock
            FROM inventario
            WHERE cantidad <= stock_minimo
                AND estado = 'Activo'
        """
        
        if user['id_rol'] == 3:
            query_stock += f" AND id_sede = {user['id_sede']}"
        
        cursor.execute(query_stock)
        stock = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'total_ventas': ventas['total_ventas'],
            'ingresos_mes': float(ventas['ingresos_mes']) if ventas['ingresos_mes'] else 0,
            'pedidos_activos': pedidos['pedidos_activos'],
            'productos_bajo_stock': stock['productos_bajo_stock']
        })
    except Exception as e:
        print(f"Error obteniendo resumen de analytics: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/dashboard/stats', methods=['GET'])
def get_dashboard_stats():
    """Estadísticas del dashboard"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        sede_filter = f" AND id_sede = {user['id_sede']}" if user['id_rol'] == 3 else ""
        
        # 1. Ventas de hoy
        query_ventas_hoy = f"""
            SELECT 
                COUNT(*) as cantidad,
                COALESCE(SUM(total), 0) as total
            FROM ventas
            WHERE estado = 'Completada'
                AND DATE(fecha_venta) = CURDATE()
                {sede_filter}
        """
        cursor.execute(query_ventas_hoy)
        ventas_hoy = cursor.fetchone()
        
        # 2. Ventas de ayer (para comparación)
        query_ventas_ayer = f"""
            SELECT COALESCE(SUM(total), 0) as total
            FROM ventas
            WHERE estado = 'Completada'
                AND DATE(fecha_venta) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)
                {sede_filter}
        """
        cursor.execute(query_ventas_ayer)
        ventas_ayer = cursor.fetchone()
        
        # 3. Pedidos pendientes
        query_pedidos = f"""
            SELECT COUNT(*) as cantidad
            FROM pedidos
            WHERE estado IN ('Pendiente', 'En_Proceso')
                {sede_filter}
        """
        cursor.execute(query_pedidos)
        pedidos = cursor.fetchone()
        
        # 4. Total de productos
        cursor.execute("SELECT COUNT(*) as cantidad FROM productos WHERE estado = 'Activo'")
        productos = cursor.fetchone()
        
        # 5. Total de clientes activos
        cursor.execute("SELECT COUNT(*) as cantidad FROM clientes WHERE estado = 'Activo'")
        clientes = cursor.fetchone()
        
        # 6. Inventario bajo stock
        query_stock = f"""
            SELECT COUNT(*) as cantidad
            FROM inventario
            WHERE cantidad <= stock_minimo
                AND estado = 'Activo'
                {sede_filter}
        """
        cursor.execute(query_stock)
        stock_bajo = cursor.fetchone()
        
        # 7. Ventas del mes
        query_ventas_mes = f"""
            SELECT 
                COUNT(*) as cantidad,
                COALESCE(SUM(total), 0) as total
            FROM ventas
            WHERE estado = 'Completada'
                AND MONTH(fecha_venta) = MONTH(CURDATE())
                AND YEAR(fecha_venta) = YEAR(CURDATE())
                {sede_filter}
        """
        cursor.execute(query_ventas_mes)
        ventas_mes = cursor.fetchone()
        
        # 8. Ventas del mes pasado (para comparación)
        query_ventas_mes_pasado = f"""
            SELECT COALESCE(SUM(total), 0) as total
            FROM ventas
            WHERE estado = 'Completada'
                AND MONTH(fecha_venta) = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
                AND YEAR(fecha_venta) = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))
                {sede_filter}
        """
        cursor.execute(query_ventas_mes_pasado)
        ventas_mes_pasado = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        # Calcular cambios porcentuales
        cambio_ventas_hoy = 0
        if ventas_ayer['total'] > 0:
            cambio_ventas_hoy = ((float(ventas_hoy['total']) - float(ventas_ayer['total'])) / float(ventas_ayer['total'])) * 100
        
        cambio_ventas_mes = 0
        if ventas_mes_pasado['total'] > 0:
            cambio_ventas_mes = ((float(ventas_mes['total']) - float(ventas_mes_pasado['total'])) / float(ventas_mes_pasado['total'])) * 100
        
        return jsonify({
            'ventas_hoy': {
                'cantidad': ventas_hoy['cantidad'],
                'total': float(ventas_hoy['total']),
                'cambio': round(cambio_ventas_hoy, 1)
            },
            'pedidos_pendientes': pedidos['cantidad'],
            'productos_total': productos['cantidad'],
            'clientes_total': clientes['cantidad'],
            'inventario_bajo': stock_bajo['cantidad'],
            'ventas_mes': {
                'cantidad': ventas_mes['cantidad'],
                'total': float(ventas_mes['total']),
                'cambio': round(cambio_ventas_mes, 1)
            }
        })
    except Exception as e:
        print(f"Error obteniendo estadísticas del dashboard: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


# ========== CATEGORÍAS ==========

@app.route('/api/categories', methods=['GET'])
def get_categories():
    """Obtener todas las categorías"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
            SELECT 
                id_categoria,
                nombre_categoria,
                descripcion,
                estado,
                fecha_creacion,
                fecha_actualizacion
            FROM categorias
            ORDER BY nombre_categoria ASC
        """
        
        cursor.execute(query)
        categories = cursor.fetchall()
        cursor.close()
        conn.close()
        
        return jsonify(categories)
    except Exception as e:
        print(f"Error obteniendo categorías: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/categories', methods=['POST'])
def create_category():
    """Crear nueva categoría"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    # Solo Admin puede crear categorías
    if user['id_rol'] != 1:
        return jsonify({'error': 'No autorizado'}), 403
    
    data = request.get_json()
    nombre_categoria = data.get('nombre_categoria')
    descripcion = data.get('descripcion', '')
    
    if not nombre_categoria:
        return jsonify({'error': 'El nombre de la categoría es obligatorio'}), 400
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Verificar si ya existe
        cursor.execute("SELECT id_categoria FROM categorias WHERE nombre_categoria = %s", (nombre_categoria,))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'error': 'Ya existe una categoría con ese nombre'}), 400
        
        query = """
            INSERT INTO categorias (nombre_categoria, descripcion, estado, fecha_creacion, fecha_actualizacion)
            VALUES (%s, %s, 'Activo', NOW(), NOW())
        """
        
        cursor.execute(query, (nombre_categoria, descripcion))
        conn.commit()
        
        new_id = cursor.lastrowid
        cursor.close()
        conn.close()
        
        return jsonify({'message': 'Categoría creada exitosamente', 'id_categoria': new_id}), 201
    except Exception as e:
        print(f"Error creando categoría: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/categories/<int:id_categoria>', methods=['PUT'])
def update_category(id_categoria):
    """Actualizar categoría"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    # Solo Admin puede actualizar categorías
    if user['id_rol'] != 1:
        return jsonify({'error': 'No autorizado'}), 403
    
    data = request.get_json()
    nombre_categoria = data.get('nombre_categoria')  # ✅ AGREGADO
    descripcion = data.get('descripcion', '')
    estado = data.get('estado', 'Activo')
    
    # ✅ AGREGADO: Validación del nombre
    if not nombre_categoria or nombre_categoria.strip() == '':
        return jsonify({'error': 'El nombre de la categoría es obligatorio'}), 400
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # ✅ ACTUALIZADO: Ahora incluye nombre_categoria
        query = """
            UPDATE categorias 
            SET nombre_categoria = %s,
                descripcion = %s,
                estado = %s,
                fecha_actualizacion = NOW()
            WHERE id_categoria = %s
        """
        
        cursor.execute(query, (nombre_categoria, descripcion, estado, id_categoria))
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({'message': 'Categoría actualizada exitosamente'})
    except Exception as e:
        print(f"Error actualizando categoría: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/categories/<int:id_categoria>', methods=['DELETE'])
def delete_category(id_categoria):
    """Desactivar categoría"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    # Solo Admin puede eliminar categorías
    if user['id_rol'] != 1:
        return jsonify({'error': 'No autorizado'}), 403
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        query = """
            UPDATE categorias 
            SET estado = 'Inactivo',
                fecha_actualizacion = NOW()
            WHERE id_categoria = %s
        """
        
        cursor.execute(query, (id_categoria,))
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({'message': 'Categoría desactivada exitosamente'})
    except Exception as e:
        print(f"Error eliminando categoría: {e}")
        return jsonify({'error': str(e)}), 500


# ========== SEDES (CRUD adicionales) ==========

@app.route('/api/locations', methods=['POST'])
def create_location():
    """Crear nueva sede"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    # Solo Admin puede crear sedes
    if user['id_rol'] != 1:
        return jsonify({'error': 'No autorizado'}), 403
    
    data = request.get_json()
    nombre_sede = data.get('nombre_sede')
    direccion = data.get('direccion')
    telefono = data.get('telefono', '')
    
    if not nombre_sede:
        return jsonify({'error': 'El nombre de la sede es obligatorio'}), 400
    
    if not direccion:
        return jsonify({'error': 'La dirección es obligatoria'}), 400
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Verificar si ya existe
        cursor.execute("SELECT id_sede FROM sedes WHERE nombre_sede = %s", (nombre_sede,))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'error': 'Ya existe una sede con ese nombre'}), 400
        
        query = """
            INSERT INTO sedes (nombre_sede, direccion, telefono, estado, fecha_creacion, fecha_actualizacion)
            VALUES (%s, %s, %s, 'Activo', NOW(), NOW())
        """
        
        cursor.execute(query, (nombre_sede, direccion, telefono))
        conn.commit()
        
        new_id = cursor.lastrowid
        cursor.close()
        conn.close()
        
        return jsonify({'message': 'Sede creada exitosamente', 'id_sede': new_id}), 201
    except Exception as e:
        print(f"Error creando sede: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/locations/<int:id_sede>', methods=['PUT'])
def update_location(id_sede):
    """Actualizar sede"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    # Solo Admin puede actualizar sedes
    if user['id_rol'] != 1:
        return jsonify({'error': 'No autorizado'}), 403
    
    data = request.get_json()
    nombre_sede = data.get('nombre_sede')  # ✅ AGREGADO
    direccion = data.get('direccion')
    telefono = data.get('telefono', '')
    estado = data.get('estado', 'Activo')
    
    # ✅ AGREGADO: Validación del nombre
    if not nombre_sede or nombre_sede.strip() == '':
        return jsonify({'error': 'El nombre de la sede es obligatorio'}), 400
    
    if not direccion:
        return jsonify({'error': 'La dirección es obligatoria'}), 400
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # ✅ ACTUALIZADO: Ahora incluye nombre_sede
        query = """
            UPDATE sedes 
            SET nombre_sede = %s,
                direccion = %s,
                telefono = %s,
                estado = %s,
                fecha_actualizacion = NOW()
            WHERE id_sede = %s
        """
        
        cursor.execute(query, (nombre_sede, direccion, telefono, estado, id_sede))
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({'message': 'Sede actualizada exitosamente'})
    except Exception as e:
        print(f"Error actualizando sede: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/locations/<int:id_sede>', methods=['DELETE'])
def delete_location(id_sede):
    """Desactivar sede"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    # Solo Admin puede eliminar sedes
    if user['id_rol'] != 1:
        return jsonify({'error': 'No autorizado'}), 403
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Verificar si hay usuarios asignados a esta sede
        cursor.execute("SELECT COUNT(*) as count FROM usuarios WHERE id_sede = %s AND estado = 'Activo'", (id_sede,))
        result = cursor.fetchone()
        if result[0] > 0:
            cursor.close()
            conn.close()
            return jsonify({'error': f'No se puede desactivar. Hay {result[0]} usuarios activos asignados a esta sede'}), 400
        
        query = """
            UPDATE sedes 
            SET estado = 'Inactivo',
                fecha_actualizacion = NOW()
            WHERE id_sede = %s
        """
        
        cursor.execute(query, (id_sede,))
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({'message': 'Sede desactivada exitosamente'})
    except Exception as e:
        print(f"Error eliminando sede: {e}")
        return jsonify({'error': str(e)}), 500


# ========== EXPORTACIÓN: PROVEEDORES ==========

@app.route('/api/export/providers/pdf', methods=['GET'])
def export_providers_pdf():
    """Exportar proveedores a PDF"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM proveedores ORDER BY nombre_completo")
        providers = cursor.fetchall()
        cursor.close()
        conn.close()
        
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        elements = []
        
        styles = getSampleStyleSheet()
        title = Paragraph("<b>Listado de Proveedores</b>", styles['Title'])
        elements.append(title)
        elements.append(Spacer(1, 20))
        
        data = [['ID', 'Nombre', 'Teléfono', 'Correo', 'Estado']]
        for p in providers:
            data.append([
                str(p['id_proveedor']),
                p['nombre_completo'][:30],
                p['telefono'] or '-',
                p['correo'] or '-',
                p['estado']
            ])
        
        table = Table(data, colWidths=[0.5*inch, 2.5*inch, 1.2*inch, 2*inch, 1*inch])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 12),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ]))
        
        elements.append(table)
        doc.build(elements)
        buffer.seek(0)
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True,
                        download_name=f'proveedores_{datetime.now().strftime("%Y%m%d")}.pdf')
    except Exception as e:
        print(f"Error exportando proveedores a PDF: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/export/providers/excel', methods=['GET'])
def export_providers_excel():
    """Exportar proveedores a Excel"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM proveedores ORDER BY nombre_completo")
        providers = cursor.fetchall()
        cursor.close()
        conn.close()
        
        wb = Workbook()
        ws = wb.active
        ws.title = "Proveedores"
        
        headers = ['ID', 'Nombre', 'Teléfono', 'Correo', 'Dirección', 'Estado']
        ws.append(headers)
        
        for cell in ws[1]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
            cell.alignment = Alignment(horizontal="center")
        
        for p in providers:
            ws.append([
                p['id_proveedor'],
                p['nombre_completo'],
                p['telefono'] or '',
                p['correo'] or '',
                p['direccion'] or '',
                p['estado']
            ])
        
        for col in ['A', 'B', 'C', 'D', 'E', 'F']:
            ws.column_dimensions[col].width = 20
        
        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        
        return send_file(buffer, mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                        as_attachment=True, download_name=f'proveedores_{datetime.now().strftime("%Y%m%d")}.xlsx')
    except Exception as e:
        print(f"Error exportando proveedores a Excel: {e}")
        return jsonify({'error': str(e)}), 500


# ========== EXPORTACIÓN: PRODUCTOS ==========

@app.route('/api/export/products/pdf', methods=['GET'])
def export_products_pdf():
    """Exportar productos a PDF con precio de compra y margen"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT 
                p.id_producto,
                p.nombre_producto,
                c.nombre_categoria,
                p.precio_compra,
                p.precio as precio_venta,
                p.margen_ganancia,
                p.estado
            FROM productos p 
            LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
            ORDER BY p.nombre_producto
        """)
        products = cursor.fetchall()
        cursor.close()
        conn.close()
        
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        elements = []
        
        styles = getSampleStyleSheet()
        title = Paragraph("<b>Listado de Productos con Análisis de Costos</b>", styles['Title'])
        elements.append(title)
        elements.append(Spacer(1, 20))
        
        # ✅ Tabla con precio_compra, precio_venta y margen
        data = [['ID', 'Producto', 'Categoría', 'P. Compra', 'P. Venta', 'Margen %', 'Estado']]
        for p in products:
            data.append([
                str(p['id_producto']),
                p['nombre_producto'][:25],
                (p['nombre_categoria'] or 'Sin cat')[:15],
                f"${float(p['precio_compra'] or 0):.2f}",
                f"${float(p['precio_venta']):.2f}",
                f"{float(p['margen_ganancia'] or 0):.1f}%",
                p['estado']
            ])
        
        table = Table(data, colWidths=[0.4*inch, 2*inch, 1.2*inch, 0.9*inch, 0.9*inch, 0.8*inch, 1*inch])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('FONTSIZE', (0, 1), (-1, -1), 8),
        ]))
        
        elements.append(table)
        doc.build(elements)
        buffer.seek(0)
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True,
                        download_name=f'productos_{datetime.now().strftime("%Y%m%d")}.pdf')
    except Exception as e:
        print(f"Error exportando productos a PDF: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/export/products/excel', methods=['GET'])
def export_products_excel():
    """Exportar productos a Excel con precio de compra y margen"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT 
                p.id_producto,
                p.nombre_producto,
                c.nombre_categoria,
                p.precio_compra,
                p.precio as precio_venta,
                p.margen_ganancia,
                p.descripcion,
                p.estado
            FROM productos p 
            LEFT JOIN categorias c ON p.id_categoria = c.id_categoria 
            ORDER BY p.nombre_producto
        """)
        products = cursor.fetchall()
        cursor.close()
        conn.close()
        
        wb = Workbook()
        ws = wb.active
        ws.title = "Productos"
        
        # ✅ Headers actualizados
        headers = ['ID', 'Producto', 'Categoría', 'Precio Compra', 'Precio Venta', 'Margen %', 'Ganancia $', 'Descripción', 'Estado']
        ws.append(headers)
        
        # Estilos de encabezados
        for cell in ws[1]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
            cell.alignment = Alignment(horizontal="center")
        
        # ✅ Datos con precio_compra, precio_venta y margen
        for p in products:
            precio_compra = float(p['precio_compra'] or 0)
            precio_venta = float(p['precio_venta'])
            margen = float(p['margen_ganancia'] or 0)
            ganancia = precio_venta - precio_compra
            
            ws.append([
                p['id_producto'],
                p['nombre_producto'],
                p['nombre_categoria'] or 'Sin categoría',
                precio_compra,
                precio_venta,
                margen,
                ganancia,
                p['descripcion'] or '',
                p['estado']
            ])
        
        # Ajustar anchos
        ws.column_dimensions['A'].width = 8
        ws.column_dimensions['B'].width = 30
        ws.column_dimensions['C'].width = 20
        ws.column_dimensions['D'].width = 15
        ws.column_dimensions['E'].width = 15
        ws.column_dimensions['F'].width = 12
        ws.column_dimensions['G'].width = 15
        ws.column_dimensions['H'].width = 40
        ws.column_dimensions['I'].width = 12
        
        # ✅ Formato de moneda para columnas D, E y G
        from openpyxl.styles import numbers
        for row in range(2, len(products) + 2):
            ws[f'D{row}'].number_format = '"$"#,##0.00'
            ws[f'E{row}'].number_format = '"$"#,##0.00'
            ws[f'F{row}'].number_format = '0.0"%"'
            ws[f'G{row}'].number_format = '"$"#,##0.00'
        
        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        
        return send_file(buffer, mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                        as_attachment=True, download_name=f'productos_{datetime.now().strftime("%Y%m%d")}.xlsx')
    except Exception as e:
        print(f"Error exportando productos a Excel: {e}")
        return jsonify({'error': str(e)}), 500

# ========== EXPORTACIÓN: INVENTARIO ==========

@app.route('/api/export/inventory/pdf', methods=['GET'])
def export_inventory_pdf():
    """Exportar inventario a PDF"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        sede_filter = f"WHERE i.id_sede = {user['id_sede']}" if user['id_rol'] == 3 else ""
        
        cursor.execute(f"""
            SELECT i.*, p.nombre_producto, s.nombre_sede, pr.nombre_completo as proveedor
            FROM inventario i
            JOIN productos p ON i.id_producto = p.id_producto
            JOIN sedes s ON i.id_sede = s.id_sede
            LEFT JOIN proveedores pr ON i.id_proveedor = pr.id_proveedor
            {sede_filter}
            ORDER BY p.nombre_producto
        """)
        inventory = cursor.fetchall()
        cursor.close()
        conn.close()
        
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4)
        elements = []
        
        styles = getSampleStyleSheet()
        title = Paragraph("<b>Inventario de Productos</b>", styles['Title'])
        elements.append(title)
        elements.append(Spacer(1, 20))
        
        data = [['Producto', 'Sede', 'Proveedor', 'Cantidad', 'Stock Mín']]
        for item in inventory:
            data.append([
                item['nombre_producto'][:25],
                item['nombre_sede'][:15],
                (item['proveedor'] or 'Sin proveedor')[:20],
                str(item['cantidad']),
                str(item['stock_minimo'])
            ])
        
        table = Table(data, colWidths=[2*inch, 1.5*inch, 1.8*inch, 1*inch, 1*inch])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ]))
        
        elements.append(table)
        doc.build(elements)
        buffer.seek(0)
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True,
                        download_name=f'inventario_{datetime.now().strftime("%Y%m%d")}.pdf')
    except Exception as e:
        print(f"Error exportando inventario a PDF: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/export/inventory/excel', methods=['GET'])
def export_inventory_excel():
    """Exportar inventario a Excel"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        sede_filter = f"WHERE i.id_sede = {user['id_sede']}" if user['id_rol'] == 3 else ""
        
        cursor.execute(f"""
            SELECT i.*, p.nombre_producto, s.nombre_sede, pr.nombre_completo as proveedor
            FROM inventario i
            JOIN productos p ON i.id_producto = p.id_producto
            JOIN sedes s ON i.id_sede = s.id_sede
            LEFT JOIN proveedores pr ON i.id_proveedor = pr.id_proveedor
            {sede_filter}
            ORDER BY p.nombre_producto
        """)
        inventory = cursor.fetchall()
        cursor.close()
        conn.close()
        
        wb = Workbook()
        ws = wb.active
        ws.title = "Inventario"
        
        headers = ['Producto', 'Sede', 'Proveedor', 'Cantidad', 'Stock Mínimo', 'Estado']
        ws.append(headers)
        
        for cell in ws[1]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
            cell.alignment = Alignment(horizontal="center")
        
        for item in inventory:
            ws.append([
                item['nombre_producto'],
                item['nombre_sede'],
                item['proveedor'] or 'Sin proveedor',
                item['cantidad'],
                item['stock_minimo'],
                item['estado']
            ])
        
        for col in ['A', 'B', 'C', 'D', 'E', 'F']:
            ws.column_dimensions[col].width = 25
        
        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        
        return send_file(buffer, mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                        as_attachment=True, download_name=f'inventario_{datetime.now().strftime("%Y%m%d")}.xlsx')
    except Exception as e:
        print(f"Error exportando inventario a Excel: {e}")
        return jsonify({'error': str(e)}), 500


# ========== EXPORTACIÓN: VENTAS ==========

@app.route('/api/export/sales/pdf', methods=['GET'])
def export_sales_pdf():
    """Exportar ventas a PDF"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        sede_filter = f"WHERE v.id_sede = {user['id_sede']}" if user['id_rol'] == 3 else ""
        
        cursor.execute(f"""
            SELECT v.*, COALESCE(c.nombre_completo, 'Sin cliente') as cliente, 
                   s.nombre_sede, u.nombre_completo as vendedor
            FROM ventas v
            LEFT JOIN clientes c ON v.id_cliente = c.id_cliente
            JOIN sedes s ON v.id_sede = s.id_sede
            JOIN usuarios u ON v.id_usuario = u.id_usuario
            {sede_filter}
            ORDER BY v.fecha_venta DESC
            LIMIT 100
        """)
        sales = cursor.fetchall()
        cursor.close()
        conn.close()
        
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4)
        elements = []
        
        styles = getSampleStyleSheet()
        title = Paragraph("<b>Reporte de Ventas</b>", styles['Title'])
        elements.append(title)
        elements.append(Spacer(1, 20))
        
        data = [['ID', 'Cliente', 'Sede', 'Total', 'Método', 'Estado', 'Fecha']]
        for sale in sales:
            data.append([
                str(sale['id_venta']),
                sale['cliente'][:20],
                sale['nombre_sede'][:12],
                f"${float(sale['total']):.2f}",
                sale['metodo_pago'],
                sale['estado'],
                sale['fecha_venta'].strftime('%d/%m/%Y')
            ])
        
        table = Table(data, colWidths=[0.5*inch, 1.8*inch, 1.2*inch, 1*inch, 1*inch, 1*inch, 1*inch])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ]))
        
        elements.append(table)
        doc.build(elements)
        buffer.seek(0)
        
        return send_file(buffer, mimetype='application/pdf', as_attachment=True,
                        download_name=f'ventas_{datetime.now().strftime("%Y%m%d")}.pdf')
    except Exception as e:
        print(f"Error exportando ventas a PDF: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/export/sales/excel', methods=['GET'])
def export_sales_excel():
    """Exportar ventas a Excel"""
    user = get_current_user()
    if not user:
        return jsonify({'error': 'No autenticado'}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        sede_filter = f"WHERE v.id_sede = {user['id_sede']}" if user['id_rol'] == 3 else ""
        
        cursor.execute(f"""
            SELECT v.*, COALESCE(c.nombre_completo, 'Sin cliente') as cliente, 
                   s.nombre_sede, u.nombre_completo as vendedor
            FROM ventas v
            LEFT JOIN clientes c ON v.id_cliente = c.id_cliente
            JOIN sedes s ON v.id_sede = s.id_sede
            JOIN usuarios u ON v.id_usuario = u.id_usuario
            {sede_filter}
            ORDER BY v.fecha_venta DESC
        """)
        sales = cursor.fetchall()
        cursor.close()
        conn.close()
        
        wb = Workbook()
        ws = wb.active
        ws.title = "Ventas"
        
        headers = ['ID', 'Cliente', 'Sede', 'Vendedor', 'Total', 'Método Pago', 'Estado', 'Fecha']
        ws.append(headers)
        
        for cell in ws[1]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
            cell.alignment = Alignment(horizontal="center")
        
        for sale in sales:
            ws.append([
                sale['id_venta'],
                sale['cliente'],
                sale['nombre_sede'],
                sale['vendedor'],
                float(sale['total']),
                sale['metodo_pago'],
                sale['estado'],
                sale['fecha_venta'].strftime('%Y-%m-%d %H:%M:%S')
            ])
        
        for col in ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']:
            ws.column_dimensions[col].width = 20
        
        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        
        return send_file(buffer, mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                        as_attachment=True, download_name=f'ventas_{datetime.now().strftime("%Y%m%d")}.xlsx')
    except Exception as e:
        print(f"Error exportando ventas a Excel: {e}")
        return jsonify({'error': str(e)}), 500



if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
