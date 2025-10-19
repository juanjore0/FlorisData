from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
import os
from werkzeug.exceptions import BadRequest

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173"])  # Permitir frontend Vite

# Configuración de BD
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',  # Tu usuario MySQL
    'password': '',  # Tu contraseña MySQL  
    'database': 'florisdata'
}

def get_db_connection():
    return mysql.connector.connect(**DB_CONFIG)

@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return jsonify({'error': 'Username y password requeridos'}), 400
        
        # Conectar a BD
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Buscar usuario
        cursor.execute(
            "SELECT * FROM users WHERE username = %s AND password = %s AND state = 'Active'",
            (username, password)
        )
        user = cursor.fetchone()
        
        if not user:
            return jsonify({'error': 'Credenciales inválidas'}), 401
        
        # Obtener rol
        cursor.execute("SELECT name FROM roles WHERE roleid = %s", (user['roleid'],))
        role_result = cursor.fetchone()
        role_name = role_result['name'] if role_result else 'User'
        
        cursor.close()
        conn.close()
        
        # Respuesta exitosa
        return jsonify({
            'token': 'jwt-token-mock',  # Generar JWT real después
            'role': role_name,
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

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
