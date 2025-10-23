import { useState } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button } from '@/components/common';

const DEFAULT_VALUES = {
  nombre_completo: '',
  empresa: '',
  telefono: '',
  correo: '',
  direccion: '',
  estado: 'Activo',
};

const ProviderForm = ({
  initialValues = DEFAULT_VALUES,
  onSubmit,
  onCancel,
  mode = 'create',
}) => {
  const [values, setValues] = useState({ ...DEFAULT_VALUES, ...initialValues });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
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
    onSubmit?.(values);
  };

  return (
    <Form onSubmit={handleSubmit}>
      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="provider-name"
            name="nombre_completo"
            label="Nombre Completo"
            value={values.nombre_completo}
            onChange={handleChange('nombre_completo')}
            error={errors.nombre_completo}
            required
          />
        </FormGroup>
        <FormGroup>
          <Input
            id="provider-empresa"
            name="empresa"
            label="Empresa"
            value={values.empresa}
            onChange={handleChange('empresa')}
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="provider-telefono"
            name="telefono"
            label="Teléfono"
            type="tel"
            value={values.telefono}
            onChange={handleChange('telefono')}
          />
        </FormGroup>
        <FormGroup>
          <Input
            id="provider-correo"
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
            id="provider-direccion"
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
            id="provider-estado"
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
          {mode === 'edit' ? 'Guardar Cambios' : 'Crear Proveedor'}
        </Button>
      </div>
    </Form>
  );
};

export default ProviderForm;
