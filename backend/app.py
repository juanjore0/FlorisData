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
    """Verificar contraseña usando bcrypt"""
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
        print("====================")

        # 3) Validación
        if not username or not password:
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

        cursor.close()
        conn.close()

        if not user:
            return jsonify({'error': 'Usuario no encontrado'}), 401

        # 5) Verificación de contraseña con fallback temporal
        password_valid = False
        # Intento bcrypt primero
        if verificar_contrasena(password, user.get('contrasena')):
            password_valid = True
        else:
            # Fallback a comparación en texto plano (para datos legacy)
            password_valid = (password == (user.get('contrasena') or ''))

        if not password_valid:
            return jsonify({'error': 'Credenciales inválidas'}), 401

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

# ... resto del archivo sin cambios ...
