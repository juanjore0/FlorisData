import { useState } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button } from '@/components/common';

const DEFAULT_VALUES = {
  id_cliente: '',
  nombre_completo: '',
  telefono: '',
  correo: '',
  direccion: '',
  estado: 'Activo',
};

const CustomersForm = ({
  initialValues = DEFAULT_VALUES,
  onSubmit,
  onCancel,
  mode = 'create',
}) => {
  const [values, setValues] = useState({ ...DEFAULT_VALUES, ...initialValues });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    
    // ⭐ Validar ID solo en modo create
    if (mode === 'create' && (!values.id_cliente || values.id_cliente.trim() === '')) {
      e.id_cliente = 'ID de cliente es requerido';
    }
    
    if (!values.nombre_completo || values.nombre_completo.trim() === '') {
      e.nombre_completo = 'Nombre completo es requerido';
    }
    
    if (values.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.correo)) {
      e.correo = 'Correo electrónico inválido';
    }
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!validate()) return;
    
    // Convertir id_cliente a número
    const payload = {
      ...values,
      id_cliente: Number(values.id_cliente)
    };
    
    onSubmit?.(payload);
  };

  return (
    <Form onSubmit={handleSubmit}>
      {/* ⭐ Campo ID - Solo visible en modo create */}
      {mode === 'create' && (
        <FormRow columns={1}>
          <FormGroup>
            <Input
              id="client-id"
              name="id_cliente"
              label="ID del Cliente (Cédula/Documento)"
              type="number"
              value={values.id_cliente}
              onChange={handleChange('id_cliente')}
              error={errors.id_cliente}
              placeholder="Ej: 1234567890"
              required
            />
          </FormGroup>
        </FormRow>
      )}

      <FormRow columns={1}>
        <FormGroup>
          <Input
            id="client-name"
            name="nombre_completo"
            label="Nombre Completo"
            value={values.nombre_completo}
            onChange={handleChange('nombre_completo')}
            error={errors.nombre_completo}
            required
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="client-telefono"
            name="telefono"
            label="Teléfono"
            type="tel"
            value={values.telefono}
            onChange={handleChange('telefono')}
          />
        </FormGroup>
        <FormGroup>
          <Input
            id="client-correo"
            name="correo"
            label="Correo Electrónico"
            type="email"
            value={values.correo}
            onChange={handleChange('correo')}
            error={errors.correo}
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={1}>
        <FormGroup>
          <Input
            id="client-direccion"
            name="direccion"
            label="Dirección"
            value={values.direccion}
            onChange={handleChange('direccion')}
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={1}>
        <FormGroup>
          <Select
            id="client-estado"
            label="Estado"
            value={values.estado}
            onChange={handleChange('estado')}
            options={[
              { label: 'Activo', value: 'Activo' },
              { label: 'Inactivo', value: 'Inactivo' }
            ]}
            required
          />
        </FormGroup>
      </FormRow>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '.5rem', marginTop: '1rem' }}>
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit">
          {mode === 'edit' ? 'Guardar Cambios' : 'Crear Cliente'}
        </Button>
      </div>
    </Form>
  );
};

export default CustomersForm;