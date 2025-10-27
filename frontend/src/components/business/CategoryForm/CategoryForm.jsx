import { useState, useEffect } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button } from '@/components/common';

const CategoryForm = ({ initialValues, onSubmit, onCancel, mode = 'create' }) => {
  const [formData, setFormData] = useState({
    nombre_categoria: '',
    descripcion: '',
    estado: 'Activo',
  });

  useEffect(() => {
    if (initialValues) {
      setFormData({
        nombre_categoria: initialValues.nombre_categoria || '',
        descripcion: initialValues.descripcion || '',
        estado: initialValues.estado || 'Activo',
      });
    }
  }, [initialValues]);

  const handleChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.nombre_categoria || formData.nombre_categoria.trim() === '') {
      alert('El nombre de la categoría es obligatorio');
      return;
    }

    onSubmit(formData);
  };

  return (
    <Form onSubmit={handleSubmit}>
      <FormRow columns={1}>
        <FormGroup>
          <Input
            id="category-name"
            label="Nombre de la Categoría"
            type="text"
            value={formData.nombre_categoria}
            onChange={handleChange('nombre_categoria')}
            placeholder="Ej: Rosas"
            required
            // ✅ CAMBIO: Ahora SÍ se puede editar en modo edit
            disabled={false}
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={1}>
        <FormGroup>
          <label htmlFor="category-description">Descripción (Opcional)</label>
          <textarea
            id="category-description"
            value={formData.descripcion}
            onChange={handleChange('descripcion')}
            rows="3"
            placeholder="Descripción de la categoría..."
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

      {mode === 'edit' && (
        <FormRow columns={1}>
          <FormGroup>
            <Select
              id="category-status"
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
        </FormRow>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit">
          {mode === 'edit' ? 'Guardar Cambios' : 'Crear Categoría'}
        </Button>
      </div>
    </Form>
  );
};

export default CategoryForm;
