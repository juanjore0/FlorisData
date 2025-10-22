# Mapeo de compatibilidad entre nombres antiguos (inglés) y nuevos (español)
# Database Compatibility Mapping

class DatabaseMapping:
    """Clase para manejar la compatibilidad entre nombres antiguos y nuevos de la BD"""
    
    # Mapeo de tablas: nombre_antiguo -> nombre_nuevo
    TABLES = {
        'users': 'usuarios',
        'products': 'productos', 
        'categories': 'categorias',
        'roles': 'roles',  # Se mantiene igual
        'clients': 'clientes',
        'suppliers': 'proveedores',
        'sales': 'ventas',
        'orders': 'pedidos',
        'inventory': 'inventario',
        'alerts': 'alertas'
    }
    
    # Mapeo de campos: tabla -> {campo_antiguo: campo_nuevo}
    FIELDS = {
        'usuarios': {
            'userid': 'id_usuario',
            'username': 'nombre_usuario', 
            'password': 'contrasena',
            'fullname': 'nombre_completo',
            'email': 'correo',
            'roleid': 'id_rol',
            'status': 'estado',
            'created_at': 'fecha_creacion',
            'updated_at': 'fecha_actualizacion'
        },
        'productos': {
            'productid': 'id_producto',
            'productname': 'nombre_producto',
            'description': 'descripcion',  # Se mantiene igual
            'price': 'precio',
            'categoryid': 'id_categoria',
            'status': 'estado',
            'imageurl': 'url_imagen',
            'minstock': 'stock_minimo',
            'currentstock': 'stock_actual',
            'created_at': 'fecha_creacion',
            'updated_at': 'fecha_actualizacion'
        },
        'categorias': {
            'categoryid': 'id_categoria',
            'categoryname': 'nombre_categoria',
            'description': 'descripcion',
            'status': 'estado',
            'created_at': 'fecha_creacion',
            'updated_at': 'fecha_actualizacion'
        },
        'roles': {
            'roleid': 'id_rol',
            'rolename': 'nombre_rol',
            'description': 'descripcion',
            'status': 'estado',
            'created_at': 'fecha_creacion',
            'updated_at': 'fecha_actualizacion'
        },
        'clientes': {
            'clientid': 'id_cliente',
            'fullname': 'nombre_completo',
            'email': 'correo',
            'phone': 'telefono',
            'address': 'direccion',
            'clienttype': 'tipo_cliente',
            'status': 'estado',
            'created_at': 'fecha_creacion',
            'updated_at': 'fecha_actualizacion'
        },
        'ventas': {
            'saleid': 'id_venta',
            'clientid': 'id_cliente',
            'userid': 'id_usuario',
            'total': 'total',
            'paymentmethod': 'metodo_pago',
            'status': 'estado',
            'notes': 'notas',
            'saledate': 'fecha_venta',
            'updated_at': 'fecha_actualizacion'
        }
    }
    
    @classmethod
    def get_new_table_name(cls, old_name):
        """Convierte nombre de tabla antiguo a nuevo"""
        return cls.TABLES.get(old_name, old_name)
    
    @classmethod
    def get_new_field_name(cls, table, old_field):
        """Convierte nombre de campo antiguo a nuevo para una tabla específica"""
        table_mapping = cls.FIELDS.get(table, {})
        return table_mapping.get(old_field, old_field)
    
    @classmethod
    def convert_query(cls, query, table_context=None):
        """Convierte una consulta SQL con nombres antiguos a nuevos"""
        converted_query = query
        
        # Convertir nombres de tablas
        for old_table, new_table in cls.TABLES.items():
            # Reemplazar en FROM, JOIN, UPDATE, etc.
            converted_query = converted_query.replace(f" {old_table} ", f" {new_table} ")
            converted_query = converted_query.replace(f" {old_table}.", f" {new_table}.")
            converted_query = converted_query.replace(f"FROM {old_table}", f"FROM {new_table}")
            converted_query = converted_query.replace(f"JOIN {old_table}", f"JOIN {new_table}")
            converted_query = converted_query.replace(f"UPDATE {old_table}", f"UPDATE {new_table}")
            converted_query = converted_query.replace(f"INTO {old_table}", f"INTO {new_table}")
        
        return converted_query
    
    @classmethod
    def convert_data_to_old_format(cls, data, table):
        """Convierte datos de la BD (formato nuevo) al formato antiguo para el frontend"""
        if not isinstance(data, dict):
            return data
            
        converted = {}
        table_mapping = cls.FIELDS.get(table, {})
        
        # Crear mapeo inverso (nuevo -> antiguo)
        reverse_mapping = {v: k for k, v in table_mapping.items()}
        
        for key, value in data.items():
            # Usar nombre antiguo si existe mapeo, sino mantener el actual
            old_key = reverse_mapping.get(key, key)
            converted[old_key] = value
            
        return converted
    
    @classmethod
    def convert_data_to_new_format(cls, data, table):
        """Convierte datos del frontend (formato antiguo) al formato nuevo para la BD"""
        if not isinstance(data, dict):
            return data
            
        converted = {}
        table_mapping = cls.FIELDS.get(table, {})
        
        for key, value in data.items():
            # Usar nombre nuevo si existe mapeo, sino mantener el actual
            new_key = table_mapping.get(key, key)
            converted[new_key] = value
            
        return converted