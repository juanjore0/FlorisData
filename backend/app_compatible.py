from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import mysql.connector
import os
import uuid
import bcrypt
from werkzeug.utils import secure_filename
from db_compatibility import DatabaseMapping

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

# ========== LOGIN CON COMPATIBILIDAD ==========
@app.route('/api/login', methods=['POST'])
def login():
    """Endpoint para login de usuario con verificación de hash y compatibilidad"""
    try:
        data = request.get_json()
        username = data.get('nombre_usuario') or data.get('username')
        password = data.get('contrasena') or data.get('password')

        if not username or not password:
            return jsonify({'error': 'Usuario y contraseña requeridos'}), 400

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

        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'Usuario no encontrado'}), 401

        if not verificar_contrasena(password, user['contrasena']):
            return jsonify({'error': 'Credenciales inválidas'}), 401

        # Convertir a formato compatible con frontend antiguo
        user_compatible = DatabaseMapping.convert_data_to_old_format(user, 'usuarios')
        
        return jsonify({
            'token': 'jwt-token-mock',
            'roleid': user['id_rol'],
            'user': {
                'id': user['id_usuario'],
                'userid': user['id_usuario'],  # Compatibilidad
                'username': user['nombre_usuario'],
                'fullname': user['nombre_completo'],
                'email': user['correo']
            }
        })
    except Exception as e:
        print(f"Error en login: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== USUARIOS CON COMPATIBILIDAD ==========
@app.route('/api/user/<int:user_id>', methods=['GET'])
def get_user_data(user_id):
    """Obtener datos del usuario con compatibilidad"""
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

        # Convertir a formato compatible
        user_compatible = DatabaseMapping.convert_data_to_old_format(user, 'usuarios')
        
        # Mantener compatibilidad con ambos formatos
        return jsonify({
            'id': user['id_usuario'],
            'userid': user['id_usuario'],
            'username': user['nombre_usuario'],
            'fullname': user['nombre_completo'],
            'email': user['correo'],
            'roleid': user['id_rol'],
            **user_compatible  # Incluir también el formato compatible
        })

    except Exception as e:
        print(f"Error obteniendo usuario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== PRODUCTOS CON COMPATIBILIDAD ==========
@app.route('/api/products', methods=['GET'])
def get_products():
    """Obtener todos los productos con compatibilidad"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        SELECT p.*, c.nombre_categoria as categoria 
        FROM productos p 
        JOIN categorias c ON p.id_categoria = c.id_categoria 
        ORDER BY p.id_producto ASC
        """
        cursor.execute(query)
        products = cursor.fetchall()
        
        # Convertir a formato compatible con frontend
        formatted_products = []
        for product in products:
            # Formato nuevo (español)
            new_format = {
                'id_producto': product['id_producto'],
                'nombre_producto': product['nombre_producto'],
                'descripcion': product['descripcion'],
                'precio': float(product['precio']),
                'categoria': product['categoria'],
                'estado': product['estado'],
                'url_imagen': product['url_imagen'],
                'fecha_creacion': product['fecha_creacion'],
                'fecha_actualizacion': product['fecha_actualizacion']
            }
            
            # Formato antiguo (inglés) para compatibilidad
            old_format = {
                'productid': product['id_producto'],
                'productname': product['nombre_producto'],
                'description': product['descripcion'],
                'price': float(product['precio']),
                'category': product['categoria'],
                'state': product['estado'],
                'imageUrl': product['url_imagen'],
                'created_at': product['fecha_creacion'],
                'updated_at': product['fecha_actualizacion']
            }
            
            # Combinar ambos formatos
            combined_format = {**new_format, **old_format}
            formatted_products.append(combined_format)
        
        cursor.close()
        conn.close()
        
        return jsonify(formatted_products)
        
    except Exception as e:
        print(f"Error obteniendo productos: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/products', methods=['POST'])
def create_product():
    """Crear nuevo producto con compatibilidad"""
    try:
        data = request.get_json()
        
        # Convertir datos del frontend al formato de BD
        converted_data = DatabaseMapping.convert_data_to_new_format(data, 'productos')
        
        # Validar campos (aceptar ambos formatos)
        product_name = data.get('productname') or data.get('nombre_producto')
        price = data.get('price') or data.get('precio')
        category = data.get('category') or data.get('categoria')
        
        if not all([product_name, price, category]):
            return jsonify({'error': 'Nombre, precio y categoría son requeridos'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Obtener ID de categoría
        cursor.execute("SELECT id_categoria FROM categorias WHERE nombre_categoria = %s", (category,))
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
            product_name,
            data.get('description') or data.get('descripcion', ''),
            float(price),
            categoria['id_categoria'],
            data.get('state') or data.get('estado', 'Disponible'),
            data.get('imageUrl') or data.get('url_imagen', '')
        ))
        
        conn.commit()
        product_id = cursor.lastrowid
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'productid': product_id,  # Formato antiguo
            'id_producto': product_id,  # Formato nuevo
            'message': 'Producto creado exitosamente'
        }), 201
        
    except Exception as e:
        print(f"Error creando producto: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

# ========== CATEGORÍAS ==========
@app.route('/api/categories', methods=['GET'])
def get_categories():
    """Obtener todas las categorías con compatibilidad"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = "SELECT * FROM categorias ORDER BY nombre_categoria ASC"
        cursor.execute(query)
        categories = cursor.fetchall()
        
        # Formato compatible
        formatted_categories = []
        for cat in categories:
            formatted_categories.append({
                'id_categoria': cat['id_categoria'],
                'categoryid': cat['id_categoria'],  # Compatibilidad
                'nombre_categoria': cat['nombre_categoria'],
                'categoryname': cat['nombre_categoria'],  # Compatibilidad
                'descripcion': cat['descripcion'],
                'description': cat['descripcion'],  # Compatibilidad
                'estado': cat['estado'],
                'status': cat['estado']  # Compatibilidad
            })
        
        cursor.close()
        conn.close()
        
        return jsonify(formatted_categories)
        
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
            file_extension = file.filename.rsplit('.', 1)[1].lower()
            unique_filename = f"{uuid.uuid4()}.{file_extension}"
            
            file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
            file.save(file_path)
            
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