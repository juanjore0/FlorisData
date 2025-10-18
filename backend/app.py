"""
FlorisData
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
from datetime import datetime

app = Flask(__name__)
CORS(app)

# ============================================
# CONFIGURACIÓN DE BASE DE DATOS
# ============================================

def get_db_connection():
    """Crea y retorna una conexión a la base de datos"""
    try:
        connection = mysql.connector.connect(
            host='localhost',
            database='florisdata',
            user='root',
            password=''  # Cambiar según tu configuración
        )
        if connection.is_connected():
            return connection
    except Error as e:
        print(f"Error al conectar a MySQL: {e}")
        return None

def close_db_connection(connection):
    """Cierra la conexión a la base de datos"""
    if connection and connection.is_connected():
        connection.close()

# ============================================
# RUTA DE PRUEBA
# ============================================

@app.route('/')
def home():
    return jsonify({
        "mensaje": "API FlorisData funcionando correctamente",
        "version": "1.0.0"
    })

@app.route('/health')
def health():
    return jsonify({"status": "healthy"}), 200

# ============================================
# ENDPOINTS DE PRODUCTOS
# ============================================

@app.route('/api/products', methods=['GET'])
def get_products():
    """Obtiene todos los productos"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT productid, productname, description, price, category, state
            FROM products
            WHERE state = 'Available'
            ORDER BY productname
        """)
        products = cursor.fetchall()
        cursor.close()
        return jsonify(products), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

@app.route('/api/products/<int:id>', methods=['GET'])
def get_product(id):
    """Obtiene un producto específico por ID"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT p.*, 
                   GROUP_CONCAT(pi.image_url) as images
            FROM products p
            LEFT JOIN product_images pi ON p.productid = pi.productid
            WHERE p.productid = %s
            GROUP BY p.productid
        """, (id,))
        product = cursor.fetchone()
        cursor.close()
        
        if product:
            # Convertir imágenes de string a lista
            if product['images']:
                product['images'] = product['images'].split(',')
            else:
                product['images'] = []
            return jsonify(product), 200
        else:
            return jsonify({"error": "Producto no encontrado"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

# @app.route('/api/users', methods=['GET'])
# def get_users():
#     """Obtiene todos los usuarios"""
#     connection = get_db_connection()
#     if not connection:
#         return jsonify({"error": "Error de conexión a la base de datos"}), 500

#     try:
#         cursor = connection.cursor(dictionary=True)
#         cursor.execute("""
#             SELECT userid, username, fullname, email, roleid, state
#             FROM users
#             ORDER BY fullname
#         """)
#         users = cursor.fetchall()
#         cursor.close()
#         return jsonify(users), 200
#     except Exception as e:
#         return jsonify({"error": str(e)}), 500
#     finally:
#         close_db_connection(connection)

@app.route('/api/products', methods=['POST'])
def create_product():
    """Crea un nuevo producto"""
    data = request.json
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor()
        sql = """
            INSERT INTO products (productname, description, price, category, state)
            VALUES (%s, %s, %s, %s, %s)
        """
        values = (
            data.get('productname'),
            data.get('description'),
            data.get('price'),
            data.get('category', 'Flowers'),
            data.get('state', 'Available')
        )
        cursor.execute(sql, values)
        connection.commit()
        product_id = cursor.lastrowid
        cursor.close()
        
        return jsonify({
            "mensaje": "Producto creado exitosamente",
            "productid": product_id
        }), 201
    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

# ============================================
# ENDPOINTS DE PROVEEDORES
# ============================================

@app.route('/api/providers', methods=['GET'])
def get_providers():
    """Obtiene todos los proveedores"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT providerid, fullname, phone, address, email, state
            FROM providers
            ORDER BY fullname
        """)
        providers = cursor.fetchall()
        cursor.close()
        return jsonify(providers), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

@app.route('/api/providers', methods=['POST'])
def create_provider():
    """Crea un nuevo proveedor"""
    data = request.json
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor()
        sql = """
            INSERT INTO providers (fullname, phone, address, email, state)
            VALUES (%s, %s, %s, %s, %s)
        """
        values = (
            data.get('fullname'),
            data.get('phone'),
            data.get('address'),
            data.get('email'),
            data.get('state', 'Active')
        )
        cursor.execute(sql, values)
        connection.commit()
        provider_id = cursor.lastrowid
        cursor.close()
        
        return jsonify({
            "mensaje": "Proveedor creado exitosamente",
            "providerid": provider_id
        }), 201
    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

# ============================================
# ENDPOINTS DE INVENTARIO
# ============================================

@app.route('/api/inventory', methods=['GET'])
def get_inventory():
    """Obtiene el inventario completo"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT i.inventoryid, i.quantity, i.min_stock, i.state,
                   p.productname, p.price,
                   pr.fullname as provider_name,
                   fl.location_name,
                   CASE 
                       WHEN i.quantity < i.min_stock THEN 'Bajo'
                       ELSE 'Normal'
                   END as stock_status
            FROM inventory i
            JOIN products p ON i.productid = p.productid
            JOIN providers pr ON i.providerid = pr.providerid
            JOIN florist_locations fl ON i.locationid = fl.locationid
            WHERE i.state = 'Active'
            ORDER BY stock_status DESC, p.productname
        """)
        inventory = cursor.fetchall()
        cursor.close()
        return jsonify(inventory), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

@app.route('/api/inventory/low-stock', methods=['GET'])
def get_low_stock():
    """Obtiene productos con stock bajo"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT i.inventoryid, i.quantity, i.min_stock,
                   p.productname, p.price,
                   pr.fullname as provider_name,
                   fl.location_name
            FROM inventory i
            JOIN products p ON i.productid = p.productid
            JOIN providers pr ON i.providerid = pr.providerid
            JOIN florist_locations fl ON i.locationid = fl.locationid
            WHERE i.quantity < i.min_stock AND i.state = 'Active'
            ORDER BY (i.min_stock - i.quantity) DESC
        """)
        low_stock = cursor.fetchall()
        cursor.close()
        return jsonify(low_stock), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

# ============================================
# ENDPOINTS DE VENTAS
# ============================================

@app.route('/api/sales', methods=['GET'])
def get_sales():
    """Obtiene todas las ventas"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT s.saleid, s.total_amount, s.sale_date, s.notes,
                   c.fullname as customer_name,
                   u.fullname as seller_name,
                   fl.location_name
            FROM sales s
            LEFT JOIN customers c ON s.customerid = c.customerid
            JOIN users u ON s.userid = u.userid
            JOIN florist_locations fl ON s.locationid = fl.locationid
            ORDER BY s.sale_date DESC
            LIMIT 50
        """)
        sales = cursor.fetchall()
        cursor.close()
        return jsonify(sales), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

@app.route('/api/sales/<int:id>', methods=['GET'])
def get_sale_details(id):
    """Obtiene el detalle de una venta específica"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor(dictionary=True)
        
        # Obtener información de la venta
        cursor.execute("""
            SELECT s.*, c.fullname as customer_name, u.fullname as seller_name
            FROM sales s
            LEFT JOIN customers c ON s.customerid = c.customerid
            JOIN users u ON s.userid = u.userid
            WHERE s.saleid = %s
        """, (id,))
        sale = cursor.fetchone()
        
        if not sale:
            cursor.close()
            return jsonify({"error": "Venta no encontrada"}), 404
        
        # Obtener detalles de productos
        cursor.execute("""
            SELECT sd.*, p.productname
            FROM sale_details sd
            JOIN products p ON sd.productid = p.productid
            WHERE sd.saleid = %s
        """, (id,))
        sale['details'] = cursor.fetchall()
        
        cursor.close()
        return jsonify(sale), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

# ============================================
# ENDPOINTS DE CLIENTES
# ============================================

@app.route('/api/customers', methods=['GET'])
def get_customers():
    """Obtiene todos los clientes"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT customerid, fullname, phone, email, address
            FROM customers
            ORDER BY fullname
        """)
        customers = cursor.fetchall()
        cursor.close()
        return jsonify(customers), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

@app.route('/api/customers', methods=['POST'])
def create_customer():
    """Crea un nuevo cliente"""
    data = request.json
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor()
        sql = """
            INSERT INTO customers (fullname, phone, email, address)
            VALUES (%s, %s, %s, %s)
        """
        values = (
            data.get('fullname'),
            data.get('phone'),
            data.get('email'),
            data.get('address')
        )
        cursor.execute(sql, values)
        connection.commit()
        customer_id = cursor.lastrowid
        cursor.close()
        
        return jsonify({
            "mensaje": "Cliente creado exitosamente",
            "customerid": customer_id
        }), 201
    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

# ============================================
# ENDPOINTS DE ALERTAS
# ============================================

@app.route('/api/alerts', methods=['GET'])
def get_alerts():
    """Obtiene todas las alertas no leídas"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute("""
            SELECT alertid, alert_type, message, related_id, is_read, created_at
            FROM alerts
            WHERE is_read = FALSE
            ORDER BY created_at DESC
            LIMIT 20
        """)
        alerts = cursor.fetchall()
        cursor.close()
        return jsonify(alerts), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

@app.route('/api/alerts/<int:id>/read', methods=['PUT'])
def mark_alert_read(id):
    """Marca una alerta como leída"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor()
        cursor.execute("""
            UPDATE alerts
            SET is_read = TRUE
            WHERE alertid = %s
        """, (id,))
        connection.commit()
        cursor.close()
        
        return jsonify({"mensaje": "Alerta marcada como leída"}), 200
    except Exception as e:
        connection.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

# ============================================
# ENDPOINTS DE ESTADÍSTICAS SIMPLES
# ============================================

@app.route('/api/statistics/dashboard', methods=['GET'])
def get_dashboard_stats():
    """Obtiene estadísticas básicas para el dashboard"""
    connection = get_db_connection()
    if not connection:
        return jsonify({"error": "Error de conexión a la base de datos"}), 500
    
    try:
        cursor = connection.cursor(dictionary=True)
        
        # Total de productos
        cursor.execute("SELECT COUNT(*) as total FROM products WHERE state = 'Available'")
        total_products = cursor.fetchone()['total']
        
        # Total de proveedores activos
        cursor.execute("SELECT COUNT(*) as total FROM providers WHERE state = 'Active'")
        total_providers = cursor.fetchone()['total']
        
        # Total de ventas del mes
        cursor.execute("""
            SELECT COUNT(*) as total, COALESCE(SUM(total_amount), 0) as monto_total
            FROM sales
            WHERE MONTH(sale_date) = MONTH(CURRENT_DATE())
            AND YEAR(sale_date) = YEAR(CURRENT_DATE())
        """)
        sales_month = cursor.fetchone()
        
        # Productos con stock bajo
        cursor.execute("""
            SELECT COUNT(*) as total
            FROM inventory
            WHERE quantity < min_stock AND state = 'Active'
        """)
        low_stock_count = cursor.fetchone()['total']
        
        # Alertas sin leer
        cursor.execute("SELECT COUNT(*) as total FROM alerts WHERE is_read = FALSE")
        unread_alerts = cursor.fetchone()['total']
        
        cursor.close()
        
        return jsonify({
            "total_products": total_products,
            "total_providers": total_providers,
            "sales_this_month": sales_month['total'],
            "revenue_this_month": float(sales_month['monto_total']),
            "low_stock_count": low_stock_count,
            "unread_alerts": unread_alerts
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        close_db_connection(connection)

# ============================================
# MANEJO DE ERRORES
# ============================================

@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Recurso no encontrado"}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({"error": "Error interno del servidor"}), 500

# ============================================
# EJECUTAR APLICACIÓN
# ============================================

if __name__ == '__main__':
    app.run(debug=True, port=5000)