from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import mysql.connector
import os
import uuid
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173"])  # Permitir frontend Vite

# Configuración para archivos - USAR RUTA ABSOLUTA
UPLOAD_FOLDER = r'C:\Users\risin\Desktop\Sexto Semestre\Bases de datos\FlorisData\upload'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
    
# Configuración de BD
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

# Crear carpeta si no existe
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route('/api/login', methods=['POST'])
def login():
    """Endpoint para login de usuario"""
    try:
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')

        if not username or not password:
            return jsonify({'error': 'Username y password requeridos'}), 400

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Consulta simple sin JOIN - solo users
        query = "SELECT * FROM users WHERE username = %s AND password = %s AND state = 'Active'"
        cursor.execute(query, (username, password))
        user = cursor.fetchone()

        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'Credenciales inválidas'}), 401

        # Devolver roleid directamente
        return jsonify({
            'token': 'jwt-token-mock',
            'roleid': user['roleid'],
            'user': {
                'id': user['userid'],
                'username': user['username'],
                'fullname': user['fullname'],
                'email': user['email']
            }
        })
    except Exception as e:
        print(f"Error en login: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/user/<int:user_id>', methods=['GET'])
def get_user_data(user_id):
    """Endpoint para obtener datos del usuario"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        query = "SELECT userid, username, fullname, email, roleid FROM users WHERE userid = %s"
        cursor.execute(query, (user_id,))
        user = cursor.fetchone()

        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'Usuario no encontrado'}), 404

        return jsonify({
            'id': user['userid'],
            'username': user['username'],
            'fullname': user['fullname'],
            'email': user['email'],
            'roleid': user['roleid']
        })

    except Exception as e:
        print(f"Error obteniendo usuario: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/upload-image', methods=['POST'])
def upload_image():
    """"Endpoint para subir imágenes"""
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
    

# ========== PRODUCTOS CRUD ==========
@app.route('/api/products', methods=['GET'])
def get_products():
    """Obtener todos los productos"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = "SELECT * FROM products ORDER BY productid ASC"
        cursor.execute(query)
        products = cursor.fetchall()
        
        # Mapear image_url a imageUrl para el frontend
        for product in products:
            product['imageUrl'] = product.get('image_url', '')
        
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
        
        # Validar datos requeridos
        required_fields = ['productname', 'price', 'category', 'state']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'Campo {field} es requerido'}), 400
        
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        query = """
        INSERT INTO products (productname, description, price, category, state, image_url) 
        VALUES (%s, %s, %s, %s, %s, %s)
        """
        
        cursor.execute(query, (
            data['productname'],
            data.get('description', ''),
            float(data['price']),
            data['category'],
            data['state'],
            data.get('imageUrl', '')  # Frontend envía 'imageUrl'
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
        cursor.execute("SELECT * FROM products WHERE productid = %s", (product_id,))
        product = cursor.fetchone()
        
        if not product:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Producto no encontrado'}), 404
        
        query = """
        UPDATE products 
        SET productname = %s, description = %s, price = %s, category = %s, state = %s, image_url = %s
        WHERE productid = %s
        """
        
        cursor.execute(query, (
            data.get('productname', product['productname']),
            data.get('description', product['description']),
            float(data.get('price', product['price'])),
            data.get('category', product['category']),
            data.get('state', product['state']),
            data.get('imageUrl', product.get('image_url', '')),  # Mapeo correcto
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
        cursor.execute("SELECT * FROM products WHERE productid = %s", (product_id,))
        product = cursor.fetchone()
        
        if not product:
            cursor.close()
            conn.close()
            return jsonify({'error': 'Producto no encontrado'}), 404
        
        # Eliminar producto
        cursor.execute("DELETE FROM products WHERE productid = %s", (product_id,))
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


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
