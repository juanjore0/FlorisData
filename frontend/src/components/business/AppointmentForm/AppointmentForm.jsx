import { useState, useEffect, useMemo } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button } from '@/components/common';

const AppointmentForm = ({ 
  initialValues, 
  onSubmit, 
  onCancel, 
  mode = 'create', 
  customers = [], 
  locations = [],
  currentUser = {} // 🔒 Nuevo prop
}) => {
  // 🔒 Detectar si es empleado
  const isEmpleado = currentUser?.id_rol === 3;
  
  const [formData, setFormData] = useState({
    id_cliente: '',
    id_sede: '',
    fecha_cita: '',
    hora_cita: '',
    tipo_cita: 'Personalizada',
    estado: 'Programada',
    titulo: '',
    descripcion: '',
    comentarios: '',
  });

  // ⭐ useEffect para formatear datos al editar
  useEffect(() => {
    if (initialValues) {
      let formattedDate = '';
      if (initialValues.fecha_cita) {
        const date = new Date(initialValues.fecha_cita);
        formattedDate = date.toISOString().split('T')[0];
      }

      let formattedTime = '';
      if (initialValues.hora_cita) {
        formattedTime = initialValues.hora_cita.substring(0, 5);
      }

      setFormData({
        id_cliente: initialValues.id_cliente || '',
        id_sede: initialValues.id_sede || '',
        fecha_cita: formattedDate,
        hora_cita: formattedTime,
        tipo_cita: initialValues.tipo_cita || 'Personalizada',
        estado: initialValues.estado || 'Programada',
        titulo: initialValues.titulo || '',
        descripcion: initialValues.descripcion || '',
        comentarios: '',
      });
    }
  }, [initialValues]);

  // 🔒 Si es empleado, asignar automáticamente su sede
  useEffect(() => {
    if (isEmpleado && currentUser.id_sede && !initialValues) {
      setFormData(prev => ({ ...prev, id_sede: currentUser.id_sede }));
    }
  }, [isEmpleado, currentUser.id_sede, initialValues]);

  const handleChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.id_cliente) {
      alert('Debe seleccionar un cliente');
      return;
    }

    if (!formData.id_sede) {
      alert('Debe seleccionar una sede');
      return;
    }

    if (!formData.fecha_cita) {
      alert('Debe especificar la fecha de la cita');
      return;
    }

    if (!formData.hora_cita) {
      alert('Debe especificar la hora de la cita');
      return;
    }

    if (!formData.titulo || formData.titulo.trim() === '') {
      alert('Debe especificar el título de la cita');
      return;
    }

    // ✅ ACTUALIZADO: Ya no envía id_usuario
    const payload = {
      ...formData,
      id_cliente: parseInt(formData.id_cliente),
      id_sede: parseInt(formData.id_sede),
    };

    onSubmit(payload);
  };

  return (
    <Form onSubmit={handleSubmit}>
      {/* Primera fila: Cliente, Sede, Tipo, Estado */}
      <FormRow columns={mode === 'edit' ? 4 : 3}>
        <FormGroup>
          <Select
            id="appointment-customer"
            label="Cliente"
            value={formData.id_cliente}
            onChange={handleChange('id_cliente')}
            options={[
              { label: 'Seleccionar cliente...', value: '' },
              ...(customers || []).filter(c => c.estado === 'Activo').map(c => ({
                label: `${c.id_cliente} - ${c.nombre_completo}`,
                value: c.id_cliente
              }))
            ]}
            required
            disabled={mode === 'edit'}
          />
        </FormGroup>

        <FormGroup>
          {/* 🔒 Selector de sede condicional */}
          {!isEmpleado ? (
            <Select
              id="appointment-location"
              label="Sede"
              value={formData.id_sede}
              onChange={handleChange('id_sede')}
              options={[
                { label: 'Seleccionar sede...', value: '' },
                ...(locations || []).map(l => ({
                  label: l.nombre_sede,
                  value: l.id_sede
                }))
              ]}
              required
              disabled={mode === 'edit'}
            />
          ) : (
            <Input
              id="appointment-location-display"
              label="Sede"
              value={locations.find(l => l.id_sede === formData.id_sede)?.nombre_sede || 'Cargando...'}
              disabled
              readOnly
            />
          )}
        </FormGroup>

        <FormGroup>
          <Select
            id="appointment-type"
            label="Tipo de Cita"
            value={formData.tipo_cita}
            onChange={handleChange('tipo_cita')}
            options={[
              { label: 'Consulta', value: 'Consulta' },
              { label: 'Evento', value: 'Evento' },
              { label: 'Personalizada', value: 'Personalizada' },
              { label: 'Seguimiento', value: 'Seguimiento' }
            ]}
            required
          />
        </FormGroup>

        {mode === 'edit' && (
          <FormGroup>
            <Select
              id="appointment-status"
              label="Estado"
              value={formData.estado}
              onChange={handleChange('estado')}
              options={[
                { label: 'Programada', value: 'Programada' },
                { label: 'Completada', value: 'Completada' },
                { label: 'No Asistió', value: 'No_Asistio' },
                { label: 'Cancelada', value: 'Cancelada' }
              ]}
              required
            />
          </FormGroup>
        )}
      </FormRow>

      {/* Segunda fila: Fecha y Hora */}
      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="appointment-date"
            label="Fecha de la Cita"
            type="date"
            value={formData.fecha_cita}
            onChange={handleChange('fecha_cita')}
            min={new Date().toISOString().split('T')[0]}
            required
          />
        </FormGroup>

        <FormGroup>
          <Input
            id="appointment-time"
            label="Hora de la Cita"
            type="time"
            value={formData.hora_cita}
            onChange={handleChange('hora_cita')}
            required
          />
        </FormGroup>
      </FormRow>

      {/* Tercera fila: Título */}
      <FormRow columns={1}>
        <FormGroup>
          <Input
            id="appointment-title"
            label="Título de la Cita"
            type="text"
            value={formData.titulo}
            onChange={handleChange('titulo')}
            placeholder="Ej: Consulta sobre arreglo floral para boda"
            required
          />
        </FormGroup>
      </FormRow>

      {/* Cuarta fila: Descripción */}
      <FormRow columns={1}>
        <FormGroup>
          <label htmlFor="appointment-description">Descripción / Notas</label>
          <textarea
            id="appointment-description"
            value={formData.descripcion}
            onChange={handleChange('descripcion')}
            rows="4"
            placeholder="Detalles adicionales sobre la cita, preferencias del cliente, etc..."
            style={{
              width: '100%',
              padding: '0.5rem',
              borderRadius: '0.375rem',
              border: '1px solid #d1d5db',
              fontFamily: 'inherit',
              fontSize: '0.875rem',
            }}
          />
        </FormGroup>
      </FormRow>

      {/* Quinta fila: Comentarios (solo en edición) */}
      {mode === 'edit' && (
        <FormRow columns={1}>
          <FormGroup>
            <label htmlFor="appointment-comments">Comentarios del Cambio</label>
            <textarea
              id="appointment-comments"
              value={formData.comentarios}
              onChange={handleChange('comentarios')}
              rows="2"
              placeholder="Opcional: Razón del cambio de estado o reprogramación..."
              style={{
                width: '100%',
                padding: '0.5rem',
                borderRadius: '0.375rem',
                border: '1px solid #d1d5db',
                fontFamily: 'inherit',
                fontSize: '0.875rem',
              }}
            />
          </FormGroup>
        </FormRow>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit">
          {mode === 'edit' ? 'Guardar Cambios' : 'Registrar Cita'}
        </Button>
      </div>
    </Form>
  );
};

export default AppointmentForm;
