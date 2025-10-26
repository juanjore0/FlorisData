import mysql.connector
import sys

DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'port': 3307,
    'password': '',
    'database': 'florisdata'
}

def test_connection():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor(dictionary=True)
        
        # Probar consultas básicas
        print("✓ Conexión exitosa a la base de datos")
        
        # Verificar tablas
        cursor.execute("SHOW TABLES")
        tables = cursor.fetchall()
        print(f"✓ Tablas encontradas: {len(tables)}")
        for table in tables:
            table_name = list(table.values())[0]
            print(f"  - {table_name}")
        
        # Verificar datos de prueba
        cursor.execute("SELECT COUNT(*) as count FROM usuarios")
        users = cursor.fetchone()
        print(f"✓ Usuarios en BD: {users['count']}")
        
        cursor.execute("SELECT COUNT(*) as count FROM productos")
        products = cursor.fetchone()
        print(f"✓ Productos en BD: {products['count']}")
        
        cursor.execute("SELECT COUNT(*) as count FROM categorias")
        categories = cursor.fetchone()
        print(f"✓ Categorías en BD: {categories['count']}")
        
        cursor.execute("SELECT COUNT(*) as count FROM clientes")
        clients = cursor.fetchone()
        print(f"✓ Clientes en BD: {clients['count']}")
        
        cursor.execute("SELECT COUNT(*) as count FROM roles")
        roles = cursor.fetchone()
        print(f"✓ Roles en BD: {roles['count']}")
        
        # Verificar estructura de tabla productos (ejemplo)
        cursor.execute("DESCRIBE productos")
        product_fields = cursor.fetchall()
        print(f"✓ Estructura tabla productos:")
        for field in product_fields:
            print(f"  - {field['Field']}: {field['Type']}")
        
        # Probar una consulta con JOIN (como la usa el app.py)
        cursor.execute("""
        SELECT p.nombre_producto, c.nombre_categoria 
        FROM productos p 
        JOIN categorias c ON p.id_categoria = c.id_categoria 
        LIMIT 3
        """)
        products_with_categories = cursor.fetchall()
        print(f"✓ Productos con categorías (muestra):")
        for product in products_with_categories:
            print(f"  - {product['nombre_producto']} ({product['nombre_categoria']})")
        
        cursor.close()
        conn.close()
        print("✓ Todo funcionando correctamente")
        print("\n=== Tu backend Flask ahora tiene estos endpoints disponibles ===")
        print("- GET/POST /api/products - Productos")
        print("- GET/POST /api/categories - Categorías")
        print("- GET/POST /api/customers - Clientes")
        print("- GET/POST /api/clients - Clientes (ruta alternativa)")
        print("- GET/POST /api/users - Usuarios")
        print("- GET /api/user/<id> - Usuario por ID")
        print("- GET /api/roles - Roles")
        print("- GET/POST /api/sales - Ventas")
        print("- GET/POST /api/inventory - Inventario")
        print("- POST /api/login - Login")
        print("- POST /api/upload-image - Subir imágenes")
        print("- GET /api/images/<filename> - Servir imágenes")
        
    except Exception as e:
        print(f"❌ Error: {e}")
        print("\nPosibles soluciones:")
        print("1. Verifica que MySQL esté ejecutándose")
        print("2. Verifica los datos de conexión en DB_CONFIG")
        print("3. Asegúrate de que la base 'florisdata' existe")
        print("4. Verifica que las tablas estén creadas")
        sys.exit(1)

if __name__ == '__main__':
    print("=== Test de Conexión FlorisData ===")
    test_connection()