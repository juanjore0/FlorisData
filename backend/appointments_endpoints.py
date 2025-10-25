# ========== CITAS CRUD ==========
from flask import request, jsonify

@app.route('/api/appointments', methods=['GET'])
def get_appointments():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        params = []
        filters = []
        fecha = request.args.get('fecha')
        id_sede = request.args.get('id_sede')
        estado = request.args.get('estado')
        id_cliente = request.args.get('id_cliente')
        if fecha:
            filters.append("c.fecha_cita = %s"); params.append(fecha)
        if id_sede:
            filters.append("c.id_sede = %s"); params.append(id_sede)
        if estado:
            filters.append("c.estado = %s"); params.append(estado)
        if id_cliente:
            filters.append("c.id_cliente = %s"); params.append(id_cliente)
        where_clause = f"WHERE {' AND '.join(filters)}" if filters else ""
        query = f"""
        SELECT 
            c.*, 
            cl.nombre_completo AS cliente,
            cl.telefono AS cliente_telefono,
            s.nombre_sede AS sede,
            u.nombre_completo AS usuario_registro
        FROM citas c
        JOIN clientes cl ON c.id_cliente = cl.id_cliente
        JOIN sedes s ON c.id_sede = s.id_sede
        JOIN usuarios u ON c.id_usuario = u.id_usuario
        {where_clause}
        ORDER BY c.fecha_cita DESC, c.hora_cita DESC
        LIMIT 300
        """
        cursor.execute(query, tuple(params))
        citas = cursor.fetchall()
        cursor.close(); conn.close()
        return jsonify(citas)
    except Exception as e:
        print(f"Error obteniendo citas: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/appointments', methods=['POST'])
def create_appointment():
    try:
        data = request.get_json()
        id_cliente = data.get('id_cliente')
        id_sede = data.get('id_sede')
        id_usuario = data.get('id_usuario', 1)
        fecha_cita = data.get('fecha_cita')
        hora_cita = data.get('hora_cita')
        titulo = data.get('titulo')
        descripcion = data.get('descripcion', '')
        tipo_cita = data.get('tipo_cita', 'Personalizada')
        estado = data.get('estado', 'Programada')
        if not all([id_cliente, id_sede, fecha_cita, hora_cita, titulo]):
            return jsonify({'error': 'Campos requeridos: cliente, sede, fecha, hora, título'}), 400
        conn = get_db_connection(); cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT 1 FROM citas 
            WHERE id_sede = %s AND fecha_cita = %s AND hora_cita = %s
        """, (id_sede, fecha_cita, hora_cita))
        conflict = cursor.fetchone()
        if conflict:
            cursor.close(); conn.close()
            return jsonify({'error': 'Ya existe una cita en esa sede a esa hora'}), 400
        cursor.execute("""
            INSERT INTO citas 
            (id_cliente, id_sede, id_usuario, fecha_cita, hora_cita, tipo_cita, estado, titulo, descripcion)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
        """, (id_cliente, id_sede, id_usuario, fecha_cita, hora_cita, tipo_cita, estado, titulo, descripcion))
        id_cita = cursor.lastrowid
        cursor.execute("""
            INSERT INTO historial_citas (id_cita, estado_anterior, estado_nuevo, id_usuario, comentarios)
            VALUES (%s, NULL, %s, %s, %s)
        """, (id_cita, estado, id_usuario, 'Creación de cita'))
        conn.commit(); cursor.close(); conn.close()
        return jsonify({'success': True, 'id_cita': id_cita, 'message': 'Cita creada'}), 201
    except Exception as e:
        print(f"Error creando cita: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/appointments/<int:id_cita>', methods=['PUT'])
def update_appointment(id_cita):
    try:
        data = request.get_json()
        conn = get_db_connection(); cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM citas WHERE id_cita = %s", (id_cita,))
        cita = cursor.fetchone()
        if not cita:
            cursor.close(); conn.close()
            return jsonify({'error': 'Cita no encontrada'}), 404
        new_fecha = data.get('fecha_cita', cita['fecha_cita'])
        new_hora  = data.get('hora_cita', cita['hora_cita'])
        new_sede  = data.get('id_sede', cita['id_sede'])
        if (new_fecha != cita['fecha_cita'] or new_hora != cita['hora_cita'] or new_sede != cita['id_sede']):
            cursor.execute("""
                SELECT 1 FROM citas 
                WHERE id_sede = %s AND fecha_cita = %s AND hora_cita = %s AND id_cita <> %s
            """, (new_sede, new_fecha, new_hora, id_cita))
            conflict = cursor.fetchone()
            if conflict:
                cursor.close(); conn.close()
                return jsonify({'error': 'Conflicto de horario en esa sede'}), 400
        cursor.execute("""
            UPDATE citas SET 
                id_cliente = %s,
                id_sede    = %s,
                id_usuario = %s,
                fecha_cita = %s,
                hora_cita  = %s,
                tipo_cita  = %s,
                estado     = %s,
                titulo     = %s,
                descripcion= %s
            WHERE id_cita = %s
        """, (
            data.get('id_cliente', cita['id_cliente']),
            data.get('id_sede', cita['id_sede']),
            data.get('id_usuario', cita['id_usuario']),
            new_fecha,
            new_hora,
            data.get('tipo_cita', cita['tipo_cita']),
            data.get('estado', cita['estado']),
            data.get('titulo', cita['titulo']),
            data.get('descripcion', cita['descripcion']),
            id_cita
        ))
        conn.commit(); cursor.close(); conn.close()
        return jsonify({'success': True, 'message': 'Cita actualizada'})
    except Exception as e:
        print(f"Error actualizando cita: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/appointments/<int:id_cita>/status', methods=['POST'])
def change_appointment_status(id_cita):
    try:
        data = request.get_json()
        nuevo_estado = data.get('estado')
        id_usuario = data.get('id_usuario', 1)
        comentarios = data.get('comentarios', '')
        if not nuevo_estado:
            return jsonify({'error': 'Debe especificar el nuevo estado'}), 400
        conn = get_db_connection(); cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM citas WHERE id_cita = %s", (id_cita,))
        cita = cursor.fetchone()
        if not cita:
            cursor.close(); conn.close()
            return jsonify({'error': 'Cita no encontrada'}), 404
        estado_anterior = cita['estado']
        cursor.execute("""
            UPDATE citas 
            SET estado = %s, 
                fecha_cancelacion = CASE WHEN %s='Cancelada' THEN NOW() ELSE fecha_cancelacion END,
                motivo_cancelacion = CASE WHEN %s='Cancelada' THEN %s ELSE motivo_cancelacion END
            WHERE id_cita = %s
        """, (nuevo_estado, nuevo_estado, nuevo_estado, comentarios if nuevo_estado == 'Cancelada' else None, id_cita))
        cursor.execute("""
            INSERT INTO historial_citas (id_cita, estado_anterior, estado_nuevo, id_usuario, comentarios)
            VALUES (%s, %s, %s, %s, %s)
        """, (id_cita, estado_anterior, nuevo_estado, id_usuario, comentarios or f"Cambio a {nuevo_estado}"))
        conn.commit(); cursor.close(); conn.close()
        return jsonify({'success': True, 'message': 'Estado actualizado'})
    except Exception as e:
        print(f"Error cambiando estado de cita: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/appointments/<int:id_cita>', methods=['DELETE'])
def delete_appointment(id_cita):
    try:
        conn = get_db_connection(); cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM citas WHERE id_cita = %s", (id_cita,))
        cita = cursor.fetchone()
        if not cita:
            cursor.close(); conn.close()
            return jsonify({'error': 'Cita no encontrada'}), 404
        cursor.execute("DELETE FROM citas WHERE id_cita = %s", (id_cita,))
        conn.commit(); cursor.close(); conn.close()
        return jsonify({'success': True, 'message': 'Cita eliminada'})
    except Exception as e:
        print(f"Error eliminando cita: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500

@app.route('/api/appointments/<int:id_cita>/history', methods=['GET'])
def get_appointment_history(id_cita):
    try:
        conn = get_db_connection(); cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT h.*, u.nombre_completo AS usuario
            FROM historial_citas h
            JOIN usuarios u ON h.id_usuario = u.id_usuario
            WHERE h.id_cita = %s
            ORDER BY h.fecha_cambio DESC
        """, (id_cita,))
        history = cursor.fetchall()
        cursor.close(); conn.close()
        return jsonify(history)
    except Exception as e:
        print(f"Error obteniendo historial: {e}")
        return jsonify({'error': 'Error interno del servidor'}), 500
