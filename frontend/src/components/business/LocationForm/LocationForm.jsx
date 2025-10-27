import { useState, useEffect } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button } from '@/components/common';

const LocationForm = ({ initialValues, onSubmit, onCancel, mode = 'create' }) => {
  const [formData, setFormData] = useState({
    nombre_sede: '',
    direccion: '',
    telefono: '',
    estado: 'Activo',
  });

  useEffect(() => {
    if (initialValues) {
      setFormData({
        nombre_sede: initialValues.nombre_sede || '',
        direccion: initialValues.direccion || '',
        telefono: initialValues.telefono || '',
        estado: initialValues.estado || 'Activo',
      });
    }
  }, [initialValues]);

  const handleChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.nombre_sede || formData.nombre_sede.trim() === '') {
      alert('El nombre de la sede es obligatorio');
      return;
    }

    if (!formData.direccion || formData.direccion.trim() === '') {
      alert('La dirección es obligatoria');
      return;
    }

    onSubmit(formData);
  };

  return (
    <Form onSubmit={handleSubmit}>
      <FormRow columns={1}>
        <FormGroup>
          <Input
            id="location-name"
            label="Nombre de la Sede"
            type="text"
            value={formData.nombre_sede}
            onChange={handleChange('nombre_sede')}
            placeholder="Ej: Sede Central"
            required
            disabled={false}  // ✅ CAMBIO: Ahora SÍ se puede editar en modo edit
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={1}>
        <FormGroup>
          <Input
            id="location-address"
            label="Dirección"
            type="text"
            value={formData.direccion}
            onChange={handleChange('direccion')}
            placeholder="Calle, número, colonia..."
            required
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="location-phone"
            label="Teléfono"
            type="tel"
            value={formData.telefono}
            onChange={handleChange('telefono')}
            placeholder="(555) 123-4567"
          />
        </FormGroup>

        {mode === 'edit' && (
          <FormGroup>
            <Select
              id="location-status"
              label="Estado"
              value={formData.estado}
              onChange={handleChange('estado')}
              options={[
                { label: 'Activo', value: 'Activo' },
                { label: 'Inactivo', value: 'Inactivo' }
              ]}
              required
            />
          </FormGroup>
        )}
      </FormRow>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit">
          {mode === 'edit' ? 'Guardar Cambios' : 'Crear Sede'}
        </Button>
      </div>
    </Form>
  );
};

export default LocationForm;
