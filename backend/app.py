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
            'roleid': user['roleid'],  # ← Cambio aquí: roleid en lugar de role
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



if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
