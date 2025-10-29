# migrate_passwords.py
from werkzeug.security import generate_password_hash
import mysql.connector

def migrate_passwords():
    conn = mysql.connector.connect(
        host="localhost",
        port=3307,
        user="root",
        password="",
        database="florisdata"
    )
    
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT id_usuario, contrasena FROM usuarios")
    users = cursor.fetchall()
    
    count = 0
    for user in users:
        # Solo hashear si no está hasheado (los hash de werkzeug empiezan con 'scrypt:' o 'pbkdf2:')
        if not user['contrasena'].startswith(('scrypt:', 'pbkdf2:')):
            hashed = generate_password_hash(user['contrasena'])
            cursor.execute(
                "UPDATE usuarios SET contrasena = %s WHERE id_usuario = %s",
                (hashed, user['id_usuario'])
            )
            count += 1
            print(f"✅ Usuario ID {user['id_usuario']} - Contraseña hasheada")
    
    conn.commit()
    cursor.close()
    conn.close()
    
    print(f"\n🎉 {count} contraseñas migradas exitosamente")

if __name__ == "__main__":
    migrate_passwords()
