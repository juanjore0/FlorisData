from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import mysql.connector
import os
import uuid
import bcrypt
from werkzeug.utils import secure_filename
from datetime import datetime, date

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173"])  # Permitir frontend Vite

# Configuración para archivos - USAR RUTA ABSOLUTA
UPLOAD_FOLDER = r'C:\Users\risin\Desktop\Sexto Semestre\Bases de datos\FlorisData\upload'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
    
# Configuración de BD - NOMBRES EN ESPAÑOL
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',  # Tu usuario MySQL
    'password': '',  # Tu contraseña MySQL  
    'database': 'florisdata'
}

def get_db_connection():
    return mysql.connector.connect(**DB_CONFIG)

def allowed_file(filename):
    """Función para verificar extensiones permitidas"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def verificar_contrasena(contrasena_plana, contrasena_hash):
    """Verificar contraseña usando bcrypt con fallback"""
    # Si el hash no parece un hash de bcrypt, devolver False para forzar el fallback
    if not contrasena_hash or not isinstance(contrasena_hash, str) or not contrasena_hash.startswith("$2"):
        return False
    try:
        return bcrypt.checkpw(contrasena_plana.encode('utf-8'), contrasena_hash.encode('utf-8'))
    except Exception:
        return False

def hash_contrasena(contrasena):
    """Crear hash de contraseña"""
    return bcrypt.hashpw(contrasena.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def serialize_datetime(obj):
    """Convierte datetime/date a string para JSON"""
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    return obj

# Crear carpeta si no existe
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ========== LOGIN CON HASH Y FALLBACK ==========
@app.route('/api/login', methods=['POST'])
def login():
    """Endpoint para login de usuario con verificación de hash y fallback a texto plano (temporal)."""
    try:
        # 1) Leer el body con tolerancia a formatos
        data = request.get_json(silent=True) or request.form.to_dict() or {}

        # 2) DEBUG: imprimir lo que está llegando
        print("=== DEBUG LOGIN ===")
        print("Body recibido:", data)
        username = data.get('nombre_usuario') or data.get('username')
        password = data.get('contrasena') or data.get('password')
        print("Extraído -> username:", username, "| password_len:", len(password) if password else None)
        
        # 3) Validación
        if not username or not password:
            print("ERROR: Usuario o contraseña faltante")
            return jsonify({'error': 'Usuario y contraseña requeridos'}), 400

        # 4) Consulta a BD
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        query = """
        SELECT u.*, r.nombre_rol 
        FROM usuarios u 
        JOIN roles r ON u.id_rol = r.id_rol 
        WHERE u.nombre_usuario = %s AND u.estado = 'Activo'
        """
        cursor.execute(query, (username,))
        user = cursor.fetchone()
        
        print("Usuario encontrado:", user is not None)
        if user:
            print("Contraseña en BD:", repr(user.get('contrasena')))
            print("Contraseña ingresada:", repr(password))

        cursor.close()
        conn.close()

        if not user:
            print("ERROR: Usuario no encontrado en BD")
            return jsonify({'error': 'Usuario no encontrado'}), 401

        # 5) Verificación de contraseña con fallback temporal
        password_valid = False
        stored_password = user.get('contrasena') or ''
        
        # Intento bcrypt primero
        if verificar_contrasena(password, stored_password):
            print("Contraseña válida con bcrypt")
            password_valid = True
        else:
            # Fallback a comparación en texto plano (para datos legacy)
            if password == stored_password:
                print("Contraseña válida con texto plano (fallback)")
                password_valid = True
            else:
                print("Contraseña inválida - bcrypt falló y texto plano no coincide")

        if not password_valid:
            print("ERROR: Credenciales inválidas")
            return jsonify({'error': 'Credenciales inválidas'}), 401

        print("LOGIN EXITOSO")
        print("====================")
        
        # 6) Respuesta OK
        return jsonify({
            'token': 'jwt-token-mock',
            'roleid': user['id_rol'],
            'user': {
                'id': user['id_usuario'],
                'userid': user['id_usuario'],
                'username': user['nombre_usuario'],
                'fullname': user['nombre_completo'],
                'email': user['correo']
            }
        })
    except Exception as e:
        print(f"Error en login: {e}")
        print("====================")
        return jsonify({'error': 'Error interno del servidor'}), 500


# ========== ENDPOINT DE MIGRACIÓN (OPCIONAL, COMENTADO) ==========
# Ejecuta una vez para migrar contraseñas en texto plano a bcrypt.
# Luego deja este endpoint deshabilitado o elimínalo.
# @app.route('/api/admin/migrate-passwords', methods=['POST'])
# def migrate_passwords():
#     try:
#         conn = get_db_connection()
#         cursor = conn.cursor(dictionary=True)
#         cursor.execute("SELECT id_usuario, contrasena FROM usuarios")
#         users = cursor.fetchall()
#         updated = 0
#         for u in users:
#             pwd = u.get('contrasena') or ''
#             if not pwd.startswith('$2'):
#                 new_hash = hash_contrasena(pwd)
#                 cursor.execute("UPDATE usuarios SET contrasena = %s WHERE id_usuario = %s", (new_hash, u['id_usuario']))
#                 updated += 1
#         conn.commit()
#         cursor.close()
#         conn.close()
#         return jsonify({'success': True, 'updated': updated})
#     except Exception as e:
#         print('Error migrando contraseñas:', e)
#         return jsonify({'error': 'Error interno del servidor'}), 500

# ========== USUARIOS ==========
@app.route('/api/user/<int:user_id>', methods=['GET'])
def get_user_data(user_id):
    """Obtener datos del usuario"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        query = """
        SELECT id_usuario, nombre_usuario, nombre_completo, correo, id_rol 
        FROM usuarios WHERE id_usuario = %s
        """
        cursor.execute(query, (user_id,))
        user = cursor.fetchone()

        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'Usuario no encontrado'}), 404

        return jsonify({
            'id': user['id_usuario'],
            'userid': user['id_usuario'],  # Compatibilidad
            'username': user['nombre_usuario'],
            'fullname': user['nombre_completo'],
            'email': user['correo'],
            'roleid': user['id_rol']
        })

    except Exception as e:
        print(f"Error obteniendo usuario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/users', methods=['GET'])
def get_users():
    """Obtener todos los usuarios con compatibilidad"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT u.*, r.nombre_rol 
        FROM usuarios u 
        JOIN roles r ON u.id_rol = r.id_rol
        ORDER BY u.nombre_usuario
        """
        cursor.execute(query)
        users = cursor.fetchall()
        
        formatted_users = []
        for user in users:
            formatted_users.append({
                'userid': user['id_usuario'],
                'username': user['nombre_usuario'],
                'fullname': user['nombre_completo'],
                'email': user['correo'],
                'roleid': user['id_rol'],
                'role_name': user['nombre_rol'],
                'state': user['estado'],
                'created_at': serialize_datetime(user['fecha_creacion'])
            })
        
        cursor.close()
        conn.close()
        return jsonify(formatted_users)
        
    except Exception as e:
        print(f"Error obteniendo usuarios: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/users', methods=['POST'])
def create_user():
    """Crear nuevo usuario con contraseña hasheada y compatibilidad"""
    try:
        data = request.get_json()
        
        # Compatibilidad con ambos formatos
        nombre_usuario = data.get('nombre_usuario') or data.get('username')
        contrasena = data.get('contrasena') or data.get('password')
        nombre_completo = data.get('nombre_completo') or data.get('fullname')
        correo = data.get('correo') or data.get('email')
        id_rol = data.get('id_rol') or data.get('roleid')
        
        if not all([nombre_usuario, contrasena, nombre_completo, correo, id_rol]):
            return jsonify({'error': 'Todos los campos son requeridos'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Verificar si el usuario ya existe
        cursor.execute("SELECT id_usuario FROM usuarios WHERE nombre_usuario = %s OR correo = %s", 
                      (nombre_usuario, correo))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'error': 'Usuario o correo ya existe'}), 400
        
        # Hashear contraseña
        hashed_password = hash_contrasena(contrasena)
        
        query = """
        INSERT INTO usuarios (nombre_usuario, contrasena, nombre_completo, correo, id_rol) 
        VALUES (%s, %s, %s, %s, %s)
        """
        
        cursor.execute(query, (nombre_usuario, hashed_password, nombre_completo, correo, id_rol))
        
        conn.commit()
        user_id = cursor.lastrowid
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'user_id': user_id,
            'userid': user_id,  # Compatibilidad
            'message': 'Usuario creado exitosamente'
        }), 201
        
    except Exception as e:
        print(f"Error creando usuario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== ROLES ==========
@app.route('/api/roles', methods=['GET'])
def get_roles():
    """Obtener todos los roles"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = "SELECT * FROM roles WHERE estado = 'Activo' ORDER BY nombre_rol"
        cursor.execute(query)
        roles = cursor.fetchall()
        
        # Formato compatible
        formatted_roles = []
        for role in roles:
            formatted_roles.append({
                'roleid': role['id_rol'],
                'rolename': role['nombre_rol'],
                'description': role['descripcion'],
                'status': role['estado']
            })
        
        cursor.close()
        conn.close()
        
        return jsonify(formatted_roles)
        
    except Exception as e:
        print(f"Error obteniendo roles: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== CATEGORÍAS CRUD ==========
@app.route('/api/categories', methods=['GET'])
def get_categories():
    """Obtener todas las categorías"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = "SELECT * FROM categorias WHERE estado = 'Activo' ORDER BY nombre_categoria"
        cursor.execute(query)
        categories = cursor.fetchall()
        
        # Mapear para compatibilidad
        formatted_categories = []
        for category in categories:
            formatted_categories.append({
                'categoryid': category['id_categoria'],
                'categoryname': category['nombre_categoria'],
                'description': category['descripcion'],
                'state': category['estado'],
                'status': category['estado'],  # Compatibilidad adicional
                'created_at': serialize_datetime(category['fecha_creacion'])
            })
        
        cursor.close()
        conn.close()
        return jsonify(formatted_categories)
        
    except Exception as e:
        print(f"Error obteniendo categorías: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/categories', methods=['POST'])
def create_category():
    """Crear nueva categoría"""
    try:
        data = request.get_json()
        
        # Compatibilidad con ambos formatos
        nombre_categoria = data.get('categoryname') or data.get('nombre_categoria')
        descripcion = data.get('description') or data.get('descripcion', '')
        
        if not nombre_categoria:
            return jsonify({'error': 'Nombre de categoría es requerido'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = "INSERT INTO categorias (nombre_categoria, descripcion) VALUES (%s, %s)"
        cursor.execute(query, (nombre_categoria, descripcion))
        
        conn.commit()
        category_id = cursor.lastrowid
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'categoryid': category_id,
            'message': 'Categoría creada exitosamente'
        }), 201
        
    except Exception as e:
        print(f"Error creando categoría: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== CLIENTES CRUD ==========
@app.route('/api/customers', methods=['GET'])
@app.route('/api/clients', methods=['GET'])
def get_customers():
    """Obtener todos los clientes (con ambas rutas para compatibilidad)"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = "SELECT * FROM clientes WHERE estado = 'Activo' ORDER BY nombre_completo"
        cursor.execute(query)
        customers = cursor.fetchall()
        
        formatted_customers = []
        for customer in customers:
            formatted_customers.append({
                'customerid': customer['id_cliente'],
                'clientid': customer['id_cliente'],  # Compatibilidad adicional
                'fullname': customer['nombre_completo'],
                'email': customer['correo'],
                'phone': customer['telefono'],
                'address': customer['direccion'],
                'customertype': customer['tipo_cliente'],
                'clienttype': customer['tipo_cliente'],  # Compatibilidad adicional
                'state': customer['estado'],
                'status': customer['estado'],  # Compatibilidad
                'created_at': serialize_datetime(customer['fecha_creacion'])
            })
        
        cursor.close()
        conn.close()
        return jsonify(formatted_customers)
        
    except Exception as e:
        print(f"Error obteniendo clientes: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/customers', methods=['POST'])
@app.route('/api/clients', methods=['POST'])
def create_customer():
    """Crear nuevo cliente (con ambas rutas para compatibilidad)"""
    try:
        data = request.get_json()
        
        # Compatibilidad con ambos formatos
        nombre_completo = data.get('fullname') or data.get('nombre_completo')
        correo = data.get('email') or data.get('correo', '')
        telefono = data.get('phone') or data.get('telefono', '')
        direccion = data.get('address') or data.get('direccion', '')
        tipo_cliente = data.get('customertype') or data.get('clienttype') or data.get('tipo_cliente', 'Regular')
        
        if not nombre_completo:
            return jsonify({'error': 'Nombre completo es requerido'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        INSERT INTO clientes (nombre_completo, correo, telefono, direccion, tipo_cliente) 
        VALUES (%s, %s, %s, %s, %s)
        """
        cursor.execute(query, (nombre_completo, correo, telefono, direccion, tipo_cliente))
        
        conn.commit()
        customer_id = cursor.lastrowid
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'customerid': customer_id,
            'clientid': customer_id,  # Compatibilidad
            'message': 'Cliente creado exitosamente'
        }), 201
        
    except Exception as e:
        print(f"Error creando cliente: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== VENTAS CRUD ==========
@app.route('/api/sales', methods=['GET'])
def get_sales():
    """Obtener todas las ventas"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT v.*, c.nombre_completo as customer_name, u.nombre_usuario as user_name
        FROM ventas v 
        LEFT JOIN clientes c ON v.id_cliente = c.id_cliente
        JOIN usuarios u ON v.id_usuario = u.id_usuario
        ORDER BY v.fecha_venta DESC
        """
        cursor.execute(query)
        sales = cursor.fetchall()
        
        formatted_sales = []
        for sale in sales:
            formatted_sales.append({
                'saleid': sale['id_venta'],
                'customerid': sale['id_cliente'],
                'customer_name': sale['customer_name'],
                'userid': sale['id_usuario'],
                'user_name': sale['user_name'],
                'total': float(sale['total']),
                'payment_method': sale['metodo_pago'],
                'paymentmethod': sale['metodo_pago'],  # Compatibilidad
                'state': sale['estado'],
                'status': sale['estado'],  # Compatibilidad
                'notes': sale['notas'],
                'sale_date': serialize_datetime(sale['fecha_venta']),
                'saledate': serialize_datetime(sale['fecha_venta'])  # Compatibilidad
            })
        
        cursor.close()
        conn.close()
        return jsonify(formatted_sales)
        
    except Exception as e:
        print(f"Error obteniendo ventas: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/sales', methods=['POST'])
def create_sale():
    """Crear nueva venta"""
    try:
        data = request.get_json()
        
        # Compatibilidad con ambos formatos
        id_cliente = data.get('customerid') or data.get('clientid') or data.get('id_cliente')
        id_usuario = data.get('userid') or data.get('id_usuario')
        total = data.get('total')
        metodo_pago = data.get('payment_method') or data.get('paymentmethod') or data.get('metodo_pago', 'Efectivo')
        notas = data.get('notes') or data.get('notas', '')
        
        if not all([id_usuario, total]):
            return jsonify({'error': 'Usuario y total son requeridos'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        INSERT INTO ventas (id_cliente, id_usuario, total, metodo_pago, notas) 
        VALUES (%s, %s, %s, %s, %s)
        """
        cursor.execute(query, (id_cliente, id_usuario, float(total), metodo_pago, notas))
        
        conn.commit()
        sale_id = cursor.lastrowid
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'saleid': sale_id,
            'message': 'Venta creada exitosamente'
        }), 201
        
    except Exception as e:
        print(f"Error creando venta: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== INVENTARIO ==========
@app.route('/api/inventory', methods=['GET'])
def get_inventory():
    """Obtener movimientos de inventario"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT i.*, p.nombre_producto, u.nombre_usuario
        FROM inventario i
        JOIN productos p ON i.id_producto = p.id_producto
        JOIN usuarios u ON i.id_usuario = u.id_usuario
        ORDER BY i.fecha_movimiento DESC
        LIMIT 100
        """
        cursor.execute(query)
        inventory = cursor.fetchall()
        
        formatted_inventory = []
        for item in inventory:
            formatted_inventory.append({
                'movementid': item['id_movimiento'],
                'productid': item['id_producto'],
                'product_name': item['nombre_producto'],
                'productname': item['nombre_producto'],  # Compatibilidad
                'movement_type': item['tipo_movimiento'],
                'movementtype': item['tipo_movimiento'],  # Compatibilidad
                'quantity': item['cantidad'],
                'reason': item['motivo'],
                'userid': item['id_usuario'],
                'user_name': item['nombre_usuario'],
                'username': item['nombre_usuario'],  # Compatibilidad
                'movement_date': serialize_datetime(item['fecha_movimiento']),
                'movementdate': serialize_datetime(item['fecha_movimiento'])  # Compatibilidad
            })
        
        cursor.close()
        conn.close()
        return jsonify(formatted_inventory)
        
    except Exception as e:
        print(f"Error obteniendo inventario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/inventory', methods=['POST'])
def create_inventory_movement():
    """Crear movimiento de inventario"""
    try:
        data = request.get_json()
        
        # Compatibilidad con ambos formatos
        id_producto = data.get('productid') or data.get('id_producto')
        tipo_movimiento = data.get('movement_type') or data.get('movementtype') or data.get('tipo_movimiento')
        cantidad = data.get('quantity') or data.get('cantidad')
        motivo = data.get('reason') or data.get('motivo', '')
        id_usuario = data.get('userid') or data.get('id_usuario')
        
        if not all([id_producto, tipo_movimiento, cantidad, id_usuario]):
            return jsonify({'error': 'Producto, tipo de movimiento, cantidad y usuario son requeridos'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Insertar movimiento
        query = """
        INSERT INTO inventario (id_producto, tipo_movimiento, cantidad, motivo, id_usuario) 
        VALUES (%s, %s, %s, %s, %s)
        """
        cursor.execute(query, (id_producto, tipo_movimiento, int(cantidad), motivo, id_usuario))
        
        # Actualizar stock del producto
        if tipo_movimiento == 'Entrada':
            update_query = "UPDATE productos SET stock_actual = stock_actual + %s WHERE id_producto = %s"
        elif tipo_movimiento == 'Salida':
            update_query = "UPDATE productos SET stock_actual = stock_actual - %s WHERE id_producto = %s"
        else:  # Ajuste
            update_query = "UPDATE productos SET stock_actual = %s WHERE id_producto = %s"
        
        cursor.execute(update_query, (int(cantidad), id_producto))
        
        conn.commit()
        movement_id = cursor.lastrowid
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'movementid': movement_id,
            'message': 'Movimiento de inventario creado exitosamente'
        }), 201
        
    except Exception as e:
        print(f"Error creando movimiento de inventario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== PRODUCTOS CRUD CON NOMBRES EN ESPAÑOL ==========
@app.route('/api/products', methods=['GET'])
def get_products():
    """Obtener todos los productos"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT p.*, c.nombre_categoria as category 
        FROM productos p 
        JOIN categorias c ON p.id_categoria = c.id_categoria 
        ORDER BY p.id_producto ASC
        """
        cursor.execute(query)
        products = cursor.fetchall()
        
        # Mapear campos para compatibilidad con frontend
        formatted_products = []
        for product in products:
            formatted_products.append({
                'productid': product['id_producto'],
                'productname': product['nombre_producto'],
                'description': product['descripcion'],
                'price': float(product['precio']),
                'categoryid': product['id_categoria'],
                'category': product['category'],
                'state': product['estado'],
                'status': product['estado'],  # Compatibilidad
                'imageUrl': product['url_imagen'],
                'imageurl': product['url_imagen'],  # Compatibilidad
                'stock_minimo': product['stock_minimo'],
                'minstock': product['stock_minimo'],  # Compatibilidad
                'stock_actual': product['stock_actual'],
                'currentstock': product['stock_actual'],  # Compatibilidad
                'created_at': serialize_datetime(product['fecha_creacion']),
                'updated_at': serialize_datetime(product['fecha_actualizacion'])
            })
        
        cursor.close()
        conn.close()
        
        return jsonify(formatted_products)
        
    except Exception as e:
        print(f"Error obteniendo productos: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/products', methods=['POST'])
def create_product():
    """Crear nuevo producto"""
    try:
        data = request.get_json()
        
        # Compatibilidad con ambos formatos
        nombre_producto = data.get('productname') or data.get('nombre_producto')
        descripcion = data.get('description') or data.get('descripcion', '')
        precio = data.get('price') or data.get('precio')
        categoria = data.get('category') or data.get('categoria')
        estado = data.get('state') or data.get('status') or data.get('estado', 'Disponible')
        url_imagen = data.get('imageUrl') or data.get('imageurl') or data.get('url_imagen', '')
        stock_minimo = data.get('minstock') or data.get('stock_minimo', 0)
        stock_actual = data.get('currentstock') or data.get('stock_actual', 0)
        
        if not all([nombre_producto, precio, categoria]):
            return jsonify({'error': 'Nombre, precio y categoría son requeridos'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Obtener ID de categoría
        cursor.execute("SELECT id_categoria FROM categorias WHERE nombre_categoria = %s", (categoria,))
        categoria_obj = cursor.fetchone()
        if not categoria_obj:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Categoría no válida'}), 400
        
        query = """
        INSERT INTO productos (nombre_producto, descripcion, precio, id_categoria, estado, url_imagen, stock_minimo, stock_actual) 
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """
        
        cursor.execute(query, (
            nombre_producto,
            descripcion,
            float(precio),
            categoria_obj['id_categoria'],
            estado,
            url_imagen,
            int(stock_minimo),
            int(stock_actual)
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
    """Actualizar producto existente"""
    try:
        data = request.get_json()
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Verificar si el producto existe
        cursor.execute("SELECT * FROM productos WHERE id_producto = %s", (product_id,))
        product = cursor.fetchone()
        
        if not product:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Producto no encontrado'}), 404
        
        # Obtener ID de categoría si se proporciona
        categoria_id = product['id_categoria']
        categoria = data.get('category') or data.get('categoria')
        if categoria:
            cursor.execute("SELECT id_categoria FROM categorias WHERE nombre_categoria = %s", (categoria,))
            categoria_obj = cursor.fetchone()
            if categoria_obj:
                categoria_id = categoria_obj['id_categoria']
        
        query = """
        UPDATE productos 
        SET nombre_producto = %s, descripcion = %s, precio = %s, id_categoria = %s, estado = %s, url_imagen = %s, stock_minimo = %s, stock_actual = %s
        WHERE id_producto = %s
        """
        
        cursor.execute(query, (
            data.get('productname') or data.get('nombre_producto', product['nombre_producto']),
            data.get('description') or data.get('descripcion', product['descripcion']),
            float(data.get('price') or data.get('precio', product['precio'])),
            categoria_id,
            data.get('state') or data.get('status') or data.get('estado', product['estado']),
            data.get('imageUrl') or data.get('imageurl') or data.get('url_imagen', product['url_imagen']),
            int(data.get('minstock') or data.get('stock_minimo', product['stock_minimo'])),
            int(data.get('currentstock') or data.get('stock_actual', product['stock_actual'])),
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
    """Eliminar producto"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Verificar si el producto existe
        cursor.execute("SELECT * FROM productos WHERE id_producto = %s", (product_id,))
        product = cursor.fetchone()
        
        if not product:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Producto no encontrado'}), 404
        
        # Eliminar producto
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
    """Endpoint para subir imágenes"""
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No se envió ningún archivo'}), 400
        
        file = request.files['image']
        
        if file.filename == '':
            return jsonify({'error': 'No se seleccionó ningún archivo'}), 400
        
        if file and allowed_file(file.filename):
            # Generar nombre único
            file_extension = file.filename.rsplit('.', 1)[1].lower()
            unique_filename = f"{uuid.uuid4()}.{file_extension}"
            
            # Guardar archivo
            file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
            file.save(file_path)
            
            # Retornar URL para acceder al archivo
            file_url = f"/api/images/{unique_filename}"
            
            return jsonify({
                'success': True,
                'filename': unique_filename,
                'url': file_url,
                'imageUrl': file_url  # Compatibilidad
            })
        else:
            return jsonify({'error': 'Tipo de archivo no permitido'}), 400
            
    except Exception as e:
        print(f"Error subiendo imagen: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/images/<filename>')
def get_image(filename):
    """Endpoint para servir las imágenes"""
    try:
        return send_from_directory(UPLOAD_FOLDER, filename)
    except FileNotFoundError:
        return jsonify({'error': 'Imagen no encontrada'}), 404

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)