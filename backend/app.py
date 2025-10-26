from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import mysql.connector
import os
import uuid
from datetime import datetime, date, timezone, timedelta

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173"])  # Permitir frontend Vite

# Configuración para archivos - USAR RUTA ABSOLUTA
UPLOAD_FOLDER = r'C:\Users\risin\Desktop\Sexto Semestre\Bases de datos\FlorisData\upload'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
    
# Configuración de BD
DB_CONFIG = {
    'host': 'localhost',
    'port': 3307,
    'user': 'root',  # Tu usuario MySQL
    'password': '',  # Tu contraseña MySQL  
    'database': 'florisdata'
}

def get_db_connection():
    return mysql.connector.connect(**DB_CONFIG)

def allowed_file(filename):
    """Función para verificar extensiones permitidas"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def serialize_datetime(obj):
    """Convierte datetime/date a string para JSON"""
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    return obj

def convert_empty_to_none(value):
    """Convierte cadenas vacías y None a None, útil para campos opcionales"""
    if value == '' or value is None:
        return None
    return value

def convert_to_int_or_none(value):
    """Convierte a int o None si está vacío"""
    if not value or value == '':
        return None
    try:
        return int(value)
    except (ValueError, TypeError):
        return None
    
def format_datetime(dt):
    """Convertir datetime a string formato MySQL"""
    if dt is None:
        return None
    return dt.strftime('%Y-%m-%d %H:%M:%S')

def format_date(d):
    """Convertir date a string"""
    if d is None:
        return None
    return d.strftime('%Y-%m-%d')
    
# Crear carpeta si no existe
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ========== LOGIN ==========
@app.route('/api/login', methods=['POST'])
def login():
    """Endpoint para login de usuario (texto plano, versión compatible con BD FlorisData)"""
    try:
        # 1) Leer el body con tolerancia a formatos
        data = request.get_json(silent=True) or request.form.to_dict() or {}

        print("=== DEBUG LOGIN ===")
        print("Body recibido:", data)
        nombre_usuario = data.get('nombre_usuario')
        contrasena = data.get('contrasena')
        print("Extraído -> nombre_usuario:", nombre_usuario, "| password_len:", len(contrasena) if contrasena else None)
        print("====================")

        # 2) Validación
        if not nombre_usuario or not contrasena:
            return jsonify({'error': 'Usuario y contraseña requeridos'}), 400

        # 3) Consulta a la BD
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

        # 4) Comparar contraseñas (texto plano)
        if contrasena != user['contrasena']:
            print("Contraseña incorrecta")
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
    """Obtener datos del usuario por ID"""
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
    """Obtener todos los usuarios"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            u.id_usuario,
            u.nombre_usuario,
            u.nombre_completo,
            u.correo,
            u.id_rol,
            u.id_sede,
            u.estado,
            u.fecha_creacion,
            u.fecha_actualizacion,
            r.nombre_rol,
            s.nombre_sede
        FROM usuarios u
        LEFT JOIN roles r ON u.id_rol = r.id_rol
        LEFT JOIN sedes s ON u.id_sede = s.id_sede
        ORDER BY u.id_usuario ASC
        """
        
        cursor.execute(query)
        users = cursor.fetchall()
        
        for user in users:
            if 'fecha_creacion' in user and user['fecha_creacion']:
                user['fecha_creacion'] = format_datetime(user['fecha_creacion'])
            if 'fecha_actualizacion' in user and user['fecha_actualizacion']:
                user['fecha_actualizacion'] = format_datetime(user['fecha_actualizacion'])
        
        cursor.close()
        conn.close()
        return jsonify(users)
        
    except Exception as e:
        print(f"Error obteniendo usuarios: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


@app.route('/api/users', methods=['POST'])
def create_user():
    """Crear nuevo usuario"""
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
        
        # Verificar si el nombre de usuario ya existe
        cursor.execute("SELECT id_usuario FROM usuarios WHERE nombre_usuario = %s", (nombre_usuario,))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'error': 'El nombre de usuario ya existe'}), 400
        
        # Verificar si el correo ya existe
        cursor.execute("SELECT id_usuario FROM usuarios WHERE correo = %s", (correo,))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'error': 'El correo ya está registrado'}), 400
        
        cursor.execute("""
            INSERT INTO usuarios (nombre_usuario, contrasena, nombre_completo, correo, id_rol, id_sede, estado)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, (nombre_usuario, contrasena, nombre_completo, correo, id_rol, id_sede, estado))
        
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
    """Actualizar usuario"""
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
        
        # Si se proporciona una nueva contraseña, actualizarla
        if 'contrasena' in data and data['contrasena']:
            contrasena = data['contrasena']
            cursor.execute("""
                UPDATE usuarios 
                SET nombre_usuario = %s, contrasena = %s, nombre_completo = %s, correo = %s, 
                    id_rol = %s, id_sede = %s, estado = %s
                WHERE id_usuario = %s
            """, (nombre_usuario, contrasena, nombre_completo, correo, id_rol, id_sede, estado, user_id))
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
    """Eliminar usuario (soft delete: marca como Inactivo)"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM usuarios WHERE id_usuario = %s", (user_id,))
        user = cursor.fetchone()
        
        if not user:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Usuario no encontrado'}), 404
        
        # Soft delete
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
    """Obtener todos los roles"""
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


# ========== PRODUCTOS ==========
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
        
        cursor.close()
        conn.close()
        
        return jsonify(products)
        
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
        
        if not all([nombre_producto, precio, categoria]):
            return jsonify({'error': 'Nombre, precio y categoría son requeridos'}), 400
        
        # Validar que el estado sea válido según el ENUM de la base de datos
        if estado not in ['Disponible', 'No_Disponible']:
            estado = 'Disponible'
        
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
        INSERT INTO productos (nombre_producto, descripcion, precio, id_categoria, estado, url_imagen) 
        VALUES (%s, %s, %s, %s, %s, %s)
        """
        
        cursor.execute(query, (
            nombre_producto,
            descripcion,
            float(precio),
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
        
        # Obtener y validar estado
        estado = data.get('state') or data.get('status') or data.get('estado', product['estado'])
        if estado not in ['Disponible', 'No_Disponible']:
            estado = product['estado']
        
        query = """
        UPDATE productos 
        SET nombre_producto = %s, descripcion = %s, precio = %s, id_categoria = %s, estado = %s, url_imagen = %s
        WHERE id_producto = %s
        """
        
        cursor.execute(query, (
            data.get('productname') or data.get('nombre_producto', product['nombre_producto']),
            data.get('description') or data.get('descripcion', product['descripcion']),
            float(data.get('price') or data.get('precio', product['precio'])),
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
    

# ========== CATEGORÍAS ==========
@app.route('/api/categories', methods=['GET'])
def get_categories():
    """Obtener todas las categorías"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = "SELECT * FROM categorias WHERE estado = 'Activo' ORDER BY nombre_categoria"
        cursor.execute(query)
        categories = cursor.fetchall()
        cursor.close()
        conn.close()
        return jsonify(categories)
        
    except Exception as e:
        print(f"Error obteniendo categorías: {e}")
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


# ========== INVENTARIO (Nueva estructura con sedes y proveedores) ==========
@app.route('/api/inventory', methods=['GET'])
def get_inventory():
    """Obtener inventario activo"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            i.id_inventario,
            i.id_producto,
            p.nombre_producto,
            i.id_sede,
            s.nombre_sede,
            i.id_proveedor,
            pr.nombre_completo as proveedor,
            i.cantidad,
            i.stock_minimo,
            i.estado
        FROM inventario i
        JOIN productos p ON i.id_producto = p.id_producto
        JOIN sedes s ON i.id_sede = s.id_sede
        LEFT JOIN proveedores pr ON i.id_proveedor = pr.id_proveedor
        ORDER BY p.nombre_producto
        """
        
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
    """Agregar item al inventario"""
    try:
        data = request.get_json()
        
        id_producto = data.get('id_producto')
        id_sede = data.get('id_sede')
        id_proveedor = data.get('id_proveedor')
        cantidad = data.get('cantidad')
        stock_minimo = data.get('stock_minimo', 10)
        estado = data.get('estado', 'Activo')
        
        if not all([id_producto, id_sede, cantidad]):
            return jsonify({'error': 'Producto, sede y cantidad son requeridos'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Verificar si ya existe ese producto en esa sede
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
    """Actualizar item del inventario y registrar movimiento si cambia la cantidad"""
    try:
        data = request.get_json()
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # ✅ Verificar si el registro existe y obtener valores actuales
        cursor.execute("SELECT * FROM inventario WHERE id_inventario = %s", (id,))
        inventory = cursor.fetchone()
        
        if not inventory:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Registro de inventario no encontrado'}), 404
        
        # ✅ Guardar cantidad anterior para el audit trail
        cantidad_anterior = inventory['cantidad']
        
        # Obtener datos del request o mantener los existentes
        id_producto = data.get('id_producto', inventory['id_producto'])
        id_sede = data.get('id_sede', inventory['id_sede'])
        id_proveedor = data.get('id_proveedor', inventory['id_proveedor'])
        cantidad = data.get('cantidad', inventory['cantidad'])
        stock_minimo = data.get('stock_minimo', inventory['stock_minimo'])
        estado = data.get('estado', inventory['estado'])
        
        # ✅ Obtener motivo y usuario para el audit trail
        motivo = data.get('motivo', 'Edición manual de inventario')
        id_usuario = data.get('id_usuario', 1)
        
        # ✅ Actualizar inventario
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
        
        # ✅ Si la cantidad cambió, registrar movimiento de tipo "Ajuste"
        cantidad_nueva = int(cantidad)
        if cantidad_nueva != cantidad_anterior:
            cursor.execute("""
                INSERT INTO movimientos_inventario 
                (id_inventario, id_proveedor, tipo_movimiento, cantidad, cantidad_anterior, cantidad_nueva, motivo, id_usuario)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                id,
                None,  # Sin proveedor en ediciones manuales
                'Ajuste',  # Tipo de movimiento
                cantidad_nueva,  # La nueva cantidad total
                cantidad_anterior,  # Cantidad antes del cambio
                cantidad_nueva,  # Cantidad después del cambio
                motivo,  # Razón del cambio
                id_usuario  # Usuario que hizo el cambio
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
    """Eliminar inventario y registrar en historial"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # ✅ Obtener información completa ANTES de eliminar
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
        
        print(f"📦 Eliminando inventario: {inventory['nombre_producto']}")  # Debug
        
        # ✅ Registrar movimiento con snapshots
        cursor.execute("""
            INSERT INTO movimientos_inventario 
            (id_inventario, id_proveedor, tipo_movimiento, cantidad, cantidad_anterior, 
             cantidad_nueva, motivo, id_usuario, nombre_producto_snapshot, nombre_sede_snapshot)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            id,
            None,
            'Eliminación',  # ✅ Ahora funcionará con el ENUM actualizado
            inventory['cantidad'],
            inventory['cantidad'],
            0,
            f"Eliminación de {inventory['nombre_producto']} de inventario",
            1,
            inventory['nombre_producto'],
            inventory['nombre_sede']
        ))
        
        print(f"✅ Movimiento registrado con ID: {cursor.lastrowid}")  # Debug
        
        # ✅ Eliminar el registro
        cursor.execute("DELETE FROM inventario WHERE id_inventario = %s", (id,))
        
        print(f"🗑️ Registro eliminado")  # Debug
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Inventario eliminado exitosamente'
        }), 200
        
    except Exception as e:
        print(f"❌ Error eliminando inventario: {e}")
        import traceback
        traceback.print_exc()  # Imprime el stack trace completo
        return jsonify({'error': str(e)}), 500


# ========== MOVIMIENTOS DE INVENTARIO ==========
@app.route('/api/inventory/movement', methods=['POST'])
def register_inventory_movement():
    try:
        data = request.get_json()
        
        id_producto = data.get('id_producto')
        id_sede = data.get('id_sede')
        id_proveedor = convert_to_int_or_none(data.get('id_proveedor'))  # ✅ Usa helper
        tipo_movimiento = data.get('tipo_movimiento', 'Entrada')
        cantidad = data.get('cantidad')
        stock_minimo = data.get('stock_minimo', 10)
        motivo = convert_empty_to_none(data.get('motivo', ''))  # ✅ Convierte '' a None
        id_usuario = data.get('id_usuario', 1)
        
        if not all([id_producto, id_sede, cantidad]):
            return jsonify({'error': 'Producto, sede y cantidad son requeridos'}), 400

        if tipo_movimiento not in ['Entrada', 'Salida', 'Ajuste']:
            return jsonify({'error': 'Tipo de movimiento inválido'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Buscar o crear inventario
        cursor.execute(
            "SELECT * FROM inventario WHERE id_producto = %s AND id_sede = %s",
            (id_producto, id_sede)
        )
        inventario = cursor.fetchone()
        
        if not inventario:
            # Crear nuevo inventario - ya no necesitas int() aquí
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
            # Actualizar proveedor del inventario solo si es una Entrada
            if tipo_movimiento == 'Entrada' and id_proveedor:
                cursor.execute(
                    "UPDATE inventario SET id_proveedor = %s WHERE id_inventario = %s",
                    (id_proveedor, inventario['id_inventario'])  # ✅ Ya es int o None
                )
                conn.commit()
        
        id_inventario = inventario['id_inventario']
        cantidad_anterior = inventario['cantidad']
        cantidad_int = int(cantidad)
        
        # Calcular nueva cantidad según tipo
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
        elif tipo_movimiento == 'Ajuste':  # ✅ Agregar manejo de Ajuste
            cantidad_nueva = cantidad_int  # En ajuste, la cantidad ES la nueva cantidad total
            if not motivo:
                motivo = 'Ajuste de inventario'
        
        # Actualizar inventario
        cursor.execute(
            "UPDATE inventario SET cantidad = %s, stock_minimo = %s WHERE id_inventario = %s",
            (cantidad_nueva, int(stock_minimo), id_inventario)
        )
        
        # Registrar movimiento CON id_proveedor
        cursor.execute("""
            INSERT INTO movimientos_inventario 
            (id_inventario, id_proveedor, tipo_movimiento, cantidad, cantidad_anterior, cantidad_nueva, motivo, id_usuario)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            id_inventario, 
            id_proveedor if tipo_movimiento == 'Entrada' else None,  # ✅ Simplificado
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
    """Obtener historial de movimientos (incluye eliminaciones)"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            m.id_movimiento,
            m.id_inventario,
            COALESCE(p.id_producto, -1) as id_producto,
            COALESCE(m.nombre_producto_snapshot, p.nombre_producto, 'Producto eliminado') as nombre_producto,
            COALESCE(m.nombre_sede_snapshot, s.nombre_sede, 'Sede eliminada') as nombre_sede,
            pr.nombre_completo as proveedor,
            m.tipo_movimiento,
            m.cantidad,
            m.cantidad_anterior,
            m.cantidad_nueva,
            m.motivo,
            u.nombre_completo as usuario,
            m.fecha_movimiento
        FROM movimientos_inventario m
        LEFT JOIN inventario i ON m.id_inventario = i.id_inventario
        LEFT JOIN productos p ON i.id_producto = p.id_producto
        LEFT JOIN sedes s ON i.id_sede = s.id_sede
        LEFT JOIN proveedores pr ON m.id_proveedor = pr.id_proveedor
        LEFT JOIN usuarios u ON m.id_usuario = u.id_usuario
        ORDER BY m.fecha_movimiento DESC
        LIMIT 200
        """
        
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
    """Obtener todas las sedes"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = "SELECT * FROM sedes WHERE estado = 'Activo' ORDER BY nombre_sede"
        cursor.execute(query)
        locations = cursor.fetchall()
        cursor.close()
        conn.close()
        return jsonify(locations)
        
    except Exception as e:
        print(f"Error obteniendo sedes: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


# ========== PROVEEDORES CRUD ==========
@app.route('/api/providers', methods=['GET'])
def get_providers():
    """Obtener todos los proveedores"""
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
    """Crear nuevo proveedor"""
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
    """Actualizar proveedor existente"""
    try:
        data = request.get_json()
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Verificar si el proveedor existe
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
    """Eliminar proveedor"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Verificar si el proveedor existe
        cursor.execute("SELECT * FROM proveedores WHERE id_proveedor = %s", (provider_id,))
        provider = cursor.fetchone()
        
        if not provider:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Proveedor no encontrado'}), 404
        
        # Eliminar proveedor (o marcar como inactivo)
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
    """Obtener todos los clientes"""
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
    """Crear nuevo cliente con ID manual"""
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
        
        # Verificar si el ID ya existe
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


@app.route('/api/customers/<int:customer_id>', methods=['PUT'])
def update_customer(customer_id):
    """Actualizar cliente existente"""
    try:
        data = request.get_json()
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Verificar si el cliente existe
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


# ========== VENTAS CRUD ==========
@app.route('/api/sales', methods=['GET'])
def get_sales():
    """Obtener todas las ventas"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            v.*,
            c.nombre_completo as cliente,
            u.nombre_completo as vendedor,
            s.nombre_sede,
            (SELECT COUNT(*) FROM detalles_venta WHERE id_venta = v.id_venta) as items_count
        FROM ventas v
        LEFT JOIN clientes c ON v.id_cliente = c.id_cliente
        JOIN usuarios u ON v.id_usuario = u.id_usuario
        JOIN sedes s ON v.id_sede = s.id_sede
        ORDER BY v.fecha_venta DESC
        LIMIT 200
        """
        
        cursor.execute(query)
        sales = cursor.fetchall()
        
        # ✅ Formatear fechas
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
    """Obtener detalles de una venta específica"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # ✅ Agregar JOIN con sedes
        cursor.execute("""
            SELECT 
                v.*,
                c.nombre_completo as cliente,
                c.telefono as cliente_telefono,
                u.nombre_completo as vendedor,
                s.nombre_sede
            FROM ventas v
            LEFT JOIN clientes c ON v.id_cliente = c.id_cliente
            JOIN usuarios u ON v.id_usuario = u.id_usuario
            JOIN sedes s ON v.id_sede = s.id_sede
            WHERE v.id_venta = %s
        """, (sale_id,))
        sale = cursor.fetchone()
        
        if not sale:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Venta no encontrada'}), 404
        
        # ✅ Formatear fechas
        if 'fecha_venta' in sale and sale['fecha_venta']:
            sale['fecha_venta'] = format_datetime(sale['fecha_venta'])
        if 'fecha_actualizacion' in sale and sale['fecha_actualizacion']:
            sale['fecha_actualizacion'] = format_datetime(sale['fecha_actualizacion'])
        
        # Obtener detalles de la venta
        cursor.execute("""
            SELECT 
                dv.*,
                p.nombre_producto,
                p.url_imagen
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
        data = request.get_json()
        
        id_cliente = data.get('id_cliente')
        id_usuario = data.get('id_usuario', 1)
        id_sede = data.get('id_sede')  # ✅ AGREGAR
        items = data.get('items', [])
        metodo_pago = data.get('metodo_pago', 'Efectivo')
        notas = data.get('notas', '')
        
        # ✅ VALIDAR sede
        if not id_sede:
            return jsonify({'error': 'Debe especificar la sede'}), 400
        
        if not items:
            return jsonify({'error': 'Debe incluir al menos un producto'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        total = sum(item['cantidad'] * item['precio_unitario'] for item in items)
        
        # ✅ INSERTAR con id_sede
        cursor.execute("""
            INSERT INTO ventas (id_cliente, id_usuario, id_sede, total, metodo_pago, estado, notas)
            VALUES (%s, %s, %s, %s, %s, 'Completada', %s)
        """, (id_cliente, id_usuario, id_sede, total, metodo_pago, notas))
        
        id_venta = cursor.lastrowid
        
        # Insertar detalles y descontar inventario
        for item in items:
            id_producto = item['id_producto']
            cantidad = item['cantidad']
            precio_unitario = item['precio_unitario']
            subtotal = cantidad * precio_unitario
            
            cursor.execute("""
                INSERT INTO detalles_venta (id_venta, id_producto, cantidad, precio_unitario, subtotal)
                VALUES (%s, %s, %s, %s, %s)
            """, (id_venta, id_producto, cantidad, precio_unitario, subtotal))
            
            # ✅ BUSCAR inventario en la sede correcta
            cursor.execute("""
                SELECT * FROM inventario 
                WHERE id_producto = %s AND id_sede = %s
            """, (id_producto, id_sede))
            
            inventario = cursor.fetchone()
            
            if not inventario:
                conn.rollback()
                return jsonify({'error': f'Producto no disponible en esta sede'}), 400
            
            if inventario['cantidad'] < cantidad:
                conn.rollback()
                return jsonify({'error': f'Stock insuficiente'}), 400
            
            cantidad_nueva = inventario['cantidad'] - cantidad
            
            cursor.execute("""
                UPDATE inventario 
                SET cantidad = %s 
                WHERE id_inventario = %s
            """, (cantidad_nueva, inventario['id_inventario']))
            
            # Registrar movimiento (opcional pero recomendado)
            cursor.execute("""
                INSERT INTO movimientos_inventario 
                (id_inventario, tipo_movimiento, cantidad, cantidad_anterior, cantidad_nueva, motivo, id_usuario)
                VALUES (%s, 'Salida', %s, %s, %s, %s, %s)
            """, (
                inventario['id_inventario'],
                cantidad,
                inventario['cantidad'],
                cantidad_nueva,
                f'Venta #{id_venta}',
                id_usuario
            ))
        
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
    """Actualizar estado de una venta"""
    try:
        data = request.get_json()
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM ventas WHERE id_venta = %s", (sale_id,))
        sale = cursor.fetchone()
        
        if not sale:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Venta no encontrada'}), 404
        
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
        data = request.get_json()
        id_usuario = data.get('id_usuario', 1)
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # ✅ OBTENER venta con id_sede
        cursor.execute("SELECT * FROM ventas WHERE id_venta = %s", (sale_id,))
        venta = cursor.fetchone()
        
        if not venta:
            return jsonify({'error': 'Venta no encontrada'}), 404
        
        if venta['estado'] == 'Cancelada':
            return jsonify({'error': 'Esta venta ya está cancelada'}), 400
        
        id_sede = venta['id_sede']  # ✅ OBTENER de la venta
        
        cursor.execute("SELECT * FROM detalles_venta WHERE id_venta = %s", (sale_id,))
        detalles = cursor.fetchall()
        
        # Devolver productos
        for detalle in detalles:
            cursor.execute("""
                SELECT * FROM inventario 
                WHERE id_producto = %s AND id_sede = %s
            """, (detalle['id_producto'], id_sede))
            
            inventario = cursor.fetchone()
            
            if inventario:
                cantidad_nueva = inventario['cantidad'] + detalle['cantidad']
                
                cursor.execute("""
                    UPDATE inventario 
                    SET cantidad = %s 
                    WHERE id_inventario = %s
                """, (cantidad_nueva, inventario['id_inventario']))
                
                # Registrar movimiento
                cursor.execute("""
                    INSERT INTO movimientos_inventario 
                    (id_inventario, tipo_movimiento, cantidad, cantidad_anterior, cantidad_nueva, motivo, id_usuario)
                    VALUES (%s, 'Entrada', %s, %s, %s, %s, %s)
                """, (
                    inventario['id_inventario'],
                    detalle['cantidad'],
                    inventario['cantidad'],
                    cantidad_nueva,
                    f'Cancelación de venta #{sale_id}',
                    id_usuario
                ))
        
        cursor.execute("UPDATE ventas SET estado = 'Cancelada' WHERE id_venta = %s", (sale_id,))
        
        conn.commit()
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': 'Venta cancelada y productos devueltos al inventario'
        }), 200
        
    except Exception as e:
        print(f"Error cancelando venta: {e}")
        return jsonify({'error': str(e)}), 500


# ========== PEDIDOS CRUD ==========
@app.route('/api/orders', methods=['GET'])
def get_orders():
    """Obtener todos los pedidos con información de sede"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            p.*,
            c.nombre_completo as cliente,
            c.telefono as cliente_telefono,
            u.nombre_completo as vendedor,
            s.nombre_sede as sede,
            (SELECT COUNT(*) FROM detalles_pedido WHERE id_pedido = p.id_pedido) as items_count,
            DATEDIFF(p.fecha_entrega, CURDATE()) as dias_para_entrega
        FROM pedidos p
        LEFT JOIN clientes c ON p.id_cliente = c.id_cliente
        JOIN usuarios u ON p.id_usuario = u.id_usuario
        LEFT JOIN sedes s ON p.id_sede = s.id_sede
        ORDER BY p.fecha_entrega ASC, p.fecha_creacion DESC
        LIMIT 200
        """
        
        cursor.execute(query)
        orders = cursor.fetchall()
        
        # ✅ Formatear fechas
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
    """Obtener detalles de un pedido específico"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT 
                p.*,
                c.nombre_completo as cliente,
                c.telefono as cliente_telefono,
                c.correo as cliente_correo,
                c.direccion as cliente_direccion,
                u.nombre_completo as vendedor,
                s.nombre_sede as sede,
                s.direccion as sede_direccion,
                s.telefono as sede_telefono
            FROM pedidos p
            LEFT JOIN clientes c ON p.id_cliente = c.id_cliente
            JOIN usuarios u ON p.id_usuario = u.id_usuario
            LEFT JOIN sedes s ON p.id_sede = s.id_sede
            WHERE p.id_pedido = %s
        """, (order_id,))
        order = cursor.fetchone()
        
        if not order:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Pedido no encontrado'}), 404
        
        # ✅ Formatear fechas
        if 'fecha_entrega' in order and order['fecha_entrega']:
            order['fecha_entrega'] = format_date(order['fecha_entrega'])
        if 'fecha_creacion' in order and order['fecha_creacion']:
            order['fecha_creacion'] = format_datetime(order['fecha_creacion'])
        if 'fecha_actualizacion' in order and order['fecha_actualizacion']:
            order['fecha_actualizacion'] = format_datetime(order['fecha_actualizacion'])
        
        cursor.execute("""
            SELECT 
                dp.*,
                p.nombre_producto,
                p.url_imagen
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
    """Crear nuevo pedido personalizado"""
    try:
        data = request.get_json()
        
        id_cliente = data.get('id_cliente')
        id_usuario = data.get('id_usuario', 1)
        id_sede = data.get('id_sede')
        fecha_entrega = data.get('fecha_entrega')
        direccion_entrega = data.get('direccion_entrega', '')
        productos = data.get('productos', [])
        notas = data.get('notas', '')
        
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
    """Actualizar pedido (estado, fecha, dirección, notas)"""
    try:
        data = request.get_json()
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM pedidos WHERE id_pedido = %s", (order_id,))
        order = cursor.fetchone()
        
        if not order:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Pedido no encontrado'}), 404
        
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
    """Completar pedido y descontar inventario de la sede registrada"""
    try:
        data = request.get_json()
        id_usuario = data.get('id_usuario', 1)
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM pedidos WHERE id_pedido = %s", (order_id,))
        pedido = cursor.fetchone()
        
        if not pedido:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Pedido no encontrado'}), 404
        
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
            
            # ✅ Registrar movimiento con snapshots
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
    """Cancelar pedido"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM pedidos WHERE id_pedido = %s", (order_id,))
        pedido = cursor.fetchone()
        
        if not pedido:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Pedido no encontrado'}), 404
        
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


# ========== CITAS CRUD ==========
@app.route('/api/appointments', methods=['GET'])
def get_appointments():
    """Obtener todas las citas con filtros opcionales"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # ✅ ESPECIFICA LAS COLUMNAS EN VEZ DE c.*
        query = """
        SELECT 
            c.id_cita,
            c.id_cliente,
            c.id_sede,
            c.id_usuario,
            c.fecha_cita,
            TIME_FORMAT(c.hora_cita, '%H:%i:%s') as hora_cita,
            c.tipo_cita,
            c.estado,
            c.titulo,
            c.descripcion,
            c.fecha_creacion,
            c.fecha_actualizacion,
            c.fecha_cancelacion,
            c.motivo_cancelacion,
            cl.nombre_completo as cliente,
            cl.telefono as cliente_telefono,
            u.nombre_completo as vendedor,
            s.nombre_sede as sede
        FROM citas c
        LEFT JOIN clientes cl ON c.id_cliente = cl.id_cliente
        JOIN usuarios u ON c.id_usuario = u.id_usuario
        LEFT JOIN sedes s ON c.id_sede = s.id_sede
        ORDER BY c.fecha_cita ASC, c.hora_cita ASC
        LIMIT 500
        """
        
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
    """Obtener detalles de una cita específica con historial"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT 
                c.*,
                cl.nombre_completo as cliente,
                cl.telefono as cliente_telefono,
                cl.correo as cliente_correo,
                cl.direccion as cliente_direccion,
                s.nombre_sede as sede,
                s.direccion as sede_direccion,
                s.telefono as sede_telefono,
                u.nombre_completo as registrado_por
            FROM citas c
            LEFT JOIN clientes cl ON c.id_cliente = cl.id_cliente
            LEFT JOIN sedes s ON c.id_sede = s.id_sede
            JOIN usuarios u ON c.id_usuario = u.id_usuario
            WHERE c.id_cita = %s
        """, (appointment_id,))
        
        appointment = cursor.fetchone()
        
        if not appointment:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Cita no encontrada'}), 404
        
        if 'fecha_cita' in appointment and appointment['fecha_cita']:
            appointment['fecha_cita'] = format_date(appointment['fecha_cita'])
        if 'fecha_creacion' in appointment and appointment['fecha_creacion']:
            appointment['fecha_creacion'] = format_datetime(appointment['fecha_creacion'])
        if 'fecha_actualizacion' in appointment and appointment['fecha_actualizacion']:
            appointment['fecha_actualizacion'] = format_datetime(appointment['fecha_actualizacion'])
        if 'fecha_cancelacion' in appointment and appointment['fecha_cancelacion']:
            appointment['fecha_cancelacion'] = format_datetime(appointment['fecha_cancelacion'])
        
        cursor.execute("""
            SELECT 
                h.*,
                u.nombre_completo as usuario_cambio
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
    """Crear nueva cita"""
    try:
        data = request.get_json()
        
        id_cliente = data.get('id_cliente')
        id_sede = data.get('id_sede')
        id_usuario = data.get('id_usuario', 1)
        fecha_cita = data.get('fecha_cita')
        hora_cita = data.get('hora_cita')
        tipo_cita = data.get('tipo_cita', 'Personalizada')
        titulo = data.get('titulo')
        descripcion = data.get('descripcion', '')
        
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
    """Actualizar cita"""
    try:
        data = request.get_json()
        id_usuario = data.get('id_usuario', 1)
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM citas WHERE id_cita = %s", (appointment_id,))
        appointment = cursor.fetchone()
        
        if not appointment:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Cita no encontrada'}), 404
        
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
    """Eliminar cita (soft delete: marca como cancelada)"""
    try:
        data = request.get_json()
        id_usuario = data.get('id_usuario', 1)
        motivo = data.get('motivo', 'Eliminada por el usuario')
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM citas WHERE id_cita = %s", (appointment_id,))
        appointment = cursor.fetchone()
        
        if not appointment:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Cita no encontrada'}), 404
        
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
    """Obtener citas próximas (próximos 3 días)"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            c.id_cita,
            c.id_cliente,
            c.id_sede,
            c.fecha_cita,
            c.hora_cita,
            c.tipo_cita,
            c.estado,
            c.titulo,
            cl.nombre_completo as cliente,
            cl.telefono as cliente_telefono,
            s.nombre_sede as sede
        FROM citas c
        LEFT JOIN clientes cl ON c.id_cliente = cl.id_cliente
        LEFT JOIN sedes s ON c.id_sede = s.id_sede
        WHERE c.estado IN ('Programada', 'Confirmada')
        AND c.fecha_cita <= DATE_ADD(CURDATE(), INTERVAL 3 DAY)
        AND c.fecha_cita >= CURDATE()
        ORDER BY c.fecha_cita ASC, c.hora_cita ASC
        """
        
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
@app.route('/api/alerts/upcoming-appointments', methods=['GET'])
def get_upcoming_appointments():
    """Obtener citas próximas (próximos 7 días) usando UTC"""
    try:
        today_utc = get_utc_today()
        fecha_limite = today_utc + timedelta(days=7)
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            c.id_cita,
            c.titulo,
            c.fecha_cita,
            TIME_FORMAT(c.hora_cita, '%H:%i') as hora_cita,
            c.estado,
            c.tipo_cita,
            cl.nombre_completo as cliente,
            cl.telefono as cliente_telefono,
            s.nombre_sede as sede
        FROM citas c
        LEFT JOIN clientes cl ON c.id_cliente = cl.id_cliente
        LEFT JOIN sedes s ON c.id_sede = s.id_sede
        WHERE c.estado = 'Programada'
        AND c.fecha_cita BETWEEN %s AND %s
        ORDER BY c.fecha_cita ASC, c.hora_cita ASC
        LIMIT 10
        """
        
        cursor.execute(query, (today_utc, fecha_limite))
        appointments = cursor.fetchall()
        
        # ⭐ Calcular días restantes en Python (UTC)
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
    """Obtener pedidos próximos a entregar (próximos 7 días) usando UTC"""
    try:
        today_utc = get_utc_today()
        fecha_limite = today_utc + timedelta(days=7)
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            p.id_pedido,
            p.fecha_entrega,
            COALESCE(p.direccion_entrega, 'Sin dirección especificada') as direccion_entrega,
            p.estado,
            p.total,
            cl.nombre_completo as cliente,
            cl.telefono as cliente_telefono,
            s.nombre_sede as sede,
            (SELECT COUNT(*) FROM detalles_pedido WHERE id_pedido = p.id_pedido) as items_count
        FROM pedidos p
        LEFT JOIN clientes cl ON p.id_cliente = cl.id_cliente
        LEFT JOIN sedes s ON p.id_sede = s.id_sede
        WHERE p.estado IN ('Pendiente', 'En_Proceso')
        AND p.fecha_entrega IS NOT NULL
        AND p.fecha_entrega BETWEEN %s AND %s
        ORDER BY p.fecha_entrega ASC
        LIMIT 10
        """
        
        cursor.execute(query, (today_utc, fecha_limite))
        orders = cursor.fetchall()
        
        # ⭐ Calcular días restantes en Python (UTC)
        for order in orders:
            order['dias_restantes'] = calculate_days_remaining(order['fecha_entrega'])
            # ⭐ Agregar un titulo basado en el número de pedido
            order['titulo'] = f"Pedido #{order['id_pedido']}"
        
        cursor.close()
        conn.close()
        return jsonify(orders)
        
    except Exception as e:
        print(f"Error obteniendo pedidos próximos: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


@app.route('/api/alerts/summary', methods=['GET'])
def get_alerts_summary():
    """Obtener resumen de todas las alertas usando UTC"""
    try:
        today_utc = get_utc_today()
        fecha_limite = today_utc + timedelta(days=7)
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Contar citas próximas
        cursor.execute("""
            SELECT COUNT(*) as count
            FROM citas
            WHERE estado = 'Programada'
            AND fecha_cita BETWEEN %s AND %s
        """, (today_utc, fecha_limite))
        upcoming_appointments = cursor.fetchone()['count']
        
        # Contar productos con bajo stock
        cursor.execute("""
            SELECT COUNT(*) as count
            FROM inventario i
            JOIN productos p ON i.id_producto = p.id_producto
            WHERE i.cantidad <= i.stock_minimo
            AND p.estado IN ('Activo', 'Disponible')
        """)
        low_stock_count = cursor.fetchone()['count']
        
        # Contar pedidos próximos
        cursor.execute("""
            SELECT COUNT(*) as count
            FROM pedidos
            WHERE estado IN ('Pendiente', 'En_Proceso')
            AND fecha_entrega BETWEEN %s AND %s
        """, (today_utc, fecha_limite))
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
    """Obtener productos con stock bajo (cantidad <= stock_minimo)"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT 
            i.id_inventario,
            p.nombre_producto,
            p.url_imagen,
            s.nombre_sede as sede,
            i.cantidad as stock_actual,
            i.stock_minimo,
            (i.stock_minimo - i.cantidad) as faltante
        FROM inventario i
        JOIN productos p ON i.id_producto = p.id_producto
        JOIN sedes s ON i.id_sede = s.id_sede
        WHERE i.cantidad <= i.stock_minimo
        AND p.estado = 'Disponible'
        ORDER BY faltante DESC, i.cantidad ASC
        LIMIT 20
        """
        
        cursor.execute(query)
        low_stock = cursor.fetchall()
        cursor.close()
        conn.close()
        return jsonify(low_stock)
        
    except Exception as e:
        print(f"Error obteniendo productos con bajo stock: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500


#


# Helper functions para UTC y cálculo de días restantes
def get_utc_now():
    """Retorna datetime actual en UTC"""
    return datetime.now(timezone.utc)

def get_utc_today():
    """Retorna solo la fecha actual en UTC (sin hora)"""
    return get_utc_now().date()

def calculate_days_remaining(target_date):
    """
    Calcula días restantes entre hoy (UTC) y una fecha objetivo
    Args:
        target_date: puede ser string '2025-10-30' o date object
    Returns:
        int: días restantes (negativo si ya pasó)
    """
    today_utc = get_utc_today()
    
    if isinstance(target_date, str):
        target = datetime.strptime(target_date, '%Y-%m-%d').date()
    elif isinstance(target_date, datetime):
        target = target_date.date()
    else:
        target = target_date
    
    delta = (target - today_utc).days
    return delta

@app.route('/api/images/<filename>')
def get_image(filename):
    """Endpoint para servir las imágenes"""
    try:
        return send_from_directory(UPLOAD_FOLDER, filename)
    except FileNotFoundError:
        return jsonify({'error': 'Imagen no encontrada'}), 404

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)