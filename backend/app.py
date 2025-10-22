from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import mysql.connector
import os
import uuid
import bcrypt
from werkzeug.utils import secure_filename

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
    """Verificar contraseña usando bcrypt"""
    return bcrypt.checkpw(contrasena_plana.encode('utf-8'), contrasena_hash.encode('utf-8'))

def hash_contrasena(contrasena):
    """Crear hash de contraseña"""
    return bcrypt.hashpw(contrasena.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

# Crear carpeta si no existe
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ========== LOGIN CON HASH ==========
@app.route('/api/login', methods=['POST'])
def login():
    """Endpoint para login de usuario con verificación de hash"""
    try:
        data = request.get_json()
        username = data.get('nombre_usuario') or data.get('username')  # Compatibilidad
        password = data.get('contrasena') or data.get('password')      # Compatibilidad

        if not username or not password:
            return jsonify({'error': 'Usuario y contraseña requeridos'}), 400

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Consulta con nombres en español
        query = """
        SELECT u.*, r.nombre_rol 
        FROM usuarios u 
        JOIN roles r ON u.id_rol = r.id_rol 
        WHERE u.nombre_usuario = %s AND u.estado = 'Activo'
        """
        cursor.execute(query, (username,))
        user = cursor.fetchone()

        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'Usuario no encontrado'}), 401

        # Verificar contraseña hasheada
        if not verificar_contrasena(password, user['contrasena']):
            return jsonify({'error': 'Credenciales inválidas'}), 401

        return jsonify({
            'token': 'jwt-token-mock',
            'roleid': user['id_rol'],  # Mantener compatibilidad con frontend
            'user': {
                'id': user['id_usuario'],
                'username': user['nombre_usuario'],
                'fullname': user['nombre_completo'],
                'email': user['correo']
            }
        })
    except Exception as e:
        print(f"Error en login: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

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
            'username': user['nombre_usuario'],
            'fullname': user['nombre_completo'],
            'email': user['correo'],
            'roleid': user['id_rol']
        })

    except Exception as e:
        print(f"Error obteniendo usuario: {e}")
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
                'url': file_url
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
                'category': product['category'],
                'state': product['estado'],
                'imageUrl': product['url_imagen'],
                'created_at': product['fecha_creacion'],
                'updated_at': product['fecha_actualizacion']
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
        
        # Validar datos requeridos
        required_fields = ['productname', 'price', 'category']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'Campo {field} es requerido'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Obtener ID de categoría
        cursor.execute("SELECT id_categoria FROM categorias WHERE nombre_categoria = %s", (data['category'],))
        categoria = cursor.fetchone()
        if not categoria:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Categoría no válida'}), 400
        
        query = """
        INSERT INTO productos (nombre_producto, descripcion, precio, id_categoria, estado, url_imagen) 
        VALUES (%s, %s, %s, %s, %s, %s)
        """
        
        cursor.execute(query, (
            data['productname'],
            data.get('description', ''),
            float(data['price']),
            categoria['id_categoria'],
            data.get('state', 'Disponible'),
            data.get('imageUrl', '')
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
        if data.get('category'):
            cursor.execute("SELECT id_categoria FROM categorias WHERE nombre_categoria = %s", (data['category'],))
            categoria = cursor.fetchone()
            if categoria:
                categoria_id = categoria['id_categoria']
        
        query = """
        UPDATE productos 
        SET nombre_producto = %s, descripcion = %s, precio = %s, id_categoria = %s, estado = %s, url_imagen = %s
        WHERE id_producto = %s
        """
        
        cursor.execute(query, (
            data.get('productname', product['nombre_producto']),
            data.get('description', product['descripcion']),
            float(data.get('price', product['precio'])),
            categoria_id,
            data.get('state', product['estado']),
            data.get('imageUrl', product['url_imagen']),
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

# ========== ENDPOINT PARA CREAR USUARIO (OPCIONAL) ==========
@app.route('/api/users', methods=['POST'])
def create_user():
    """Crear nuevo usuario con contraseña hasheada"""
    try:
        data = request.get_json()
        
        required_fields = ['nombre_usuario', 'contrasena', 'nombre_completo', 'correo', 'id_rol']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'Campo {field} es requerido'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Verificar si el usuario ya existe
        cursor.execute("SELECT id_usuario FROM usuarios WHERE nombre_usuario = %s OR correo = %s", 
                      (data['nombre_usuario'], data['correo']))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            return jsonify({'error': 'Usuario o correo ya existe'}), 400
        
        # Hashear contraseña
        hashed_password = hash_contrasena(data['contrasena'])
        
        query = """
        INSERT INTO usuarios (nombre_usuario, contrasena, nombre_completo, correo, id_rol) 
        VALUES (%s, %s, %s, %s, %s)
        """
        
        cursor.execute(query, (
            data['nombre_usuario'],
            hashed_password,
            data['nombre_completo'],
            data['correo'],
            data['id_rol']
        ))
        
        conn.commit()
        user_id = cursor.lastrowid
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'user_id': user_id,
            'message': 'Usuario creado exitosamente'
        }), 201
        
    except Exception as e:
        print(f"Error creando usuario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)