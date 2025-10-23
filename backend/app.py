from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import mysql.connector
import os
import uuid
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

def serialize_datetime(obj):
    """Convierte datetime/date a string para JSON"""
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    return obj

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
            'usuario': user,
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
            data.get('state') or data.get('status') or data.get('estado', product['estado']),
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

@app.route('/api/images/<filename>')
def get_image(filename):
    """Endpoint para servir las imágenes"""
    try:
        return send_from_directory(UPLOAD_FOLDER, filename)
    except FileNotFoundError:
        return jsonify({'error': 'Imagen no encontrada'}), 404

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)