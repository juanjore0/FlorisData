import { useState, useEffect } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button, Textarea } from '@/components/common';

// Ajuste al esquema real:
// products: productname, description, price, category ('Flowers'|'Arrangements'|'Accessories'), state ('Available'|'Unavailable')

const DEFAULT_VALUES = {
  productname: '',
  description: '',
  price: '',
  category: 'Flowers',
  state: 'Available',
  imageFile: null,   // para etapa de subida real
  imageUrl: '',      // preview temporal
};

const ProductForm = ({
  initialValues = DEFAULT_VALUES,
  onSubmit,
  onCancel,
  mode = 'create',
  categories = ['Flowers', 'Arrangements', 'Accessories'],
  states = ['Available', 'Unavailable'],
}) => {
  const [values, setValues] = useState({ ...DEFAULT_VALUES, ...initialValues });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setValues({ ...DEFAULT_VALUES, ...initialValues });
    setErrors({});
  }, [initialValues]);

  const validate = () => {
    const e = {};
    if (!values.productname?.trim()) e.productname = 'Nombre requerido';
    if (!values.category) e.category = 'Selecciona una categoría';
    if (values.price === '' || isNaN(Number(values.price)) || Number(values.price) < 0) {
      e.price = 'Precio inválido';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (key) => (e) => {
    setValues((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setErrors((prev) => ({ ...prev, imageFile: 'Formato no soportado (usa JPG, PNG o WEBP)' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, imageFile: 'La imagen supera 5MB' }));
      return;
    }
    const tempUrl = URL.createObjectURL(file);
    setValues((prev) => ({ ...prev, imageFile: file, imageUrl: tempUrl }));
    setErrors((prev) => ({ ...prev, imageFile: undefined }));
  };

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!validate()) return;
    const payload = {
      productname: values.productname,
      description: values.description || '',
      price: Number(values.price),
      category: values.category,
      state: values.state,
      imageFile: values.imageFile, // para backend
      imageUrl: values.imageUrl,   // preview temporal
    };
    onSubmit?.(payload);
  };

  return (
    <Form onSubmit={handleSubmit}>
      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="pf-productname"
            label="Nombre del Producto"
            value={values.productname}
            onChange={handleChange('productname')}
            error={errors.productname}
            required
          />
        </FormGroup>
        <FormGroup>
          <Select
            id="pf-category"
            label="Categoría"
            value={values.category}
            onChange={handleChange('category')}
            options={categories.map((c) => ({ label: c, value: c }))}
            error={errors.category}
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={1}>
        <FormGroup>
          <Textarea
            id="pf-description"
            label="Descripción"
            rows={3}
            value={values.description}
            onChange={handleChange('description')}
            helperText="Opcional"
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="pf-price"
            label="Precio"
            type="number"
            step="0.01"
            value={values.price}
            onChange={handleChange('price')}
            error={errors.price}
            required
          />
        </FormGroup>
        <FormGroup>
          <Select
            id="pf-state"
            label="Estado"
            value={values.state}
            onChange={handleChange('state')}
            options={states.map((s) => ({ label: s, value: s }))}
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="pf-image-file"
            label="Imagen del producto"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            error={errors.imageFile}
          />
          {values.imageUrl && (
            <div style={{ marginTop: '.5rem' }}>
              <img
                src={values.imageUrl}
                alt={values.productname || 'Vista previa'}
                style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 8, border: '1px solid #e5e7eb' }}
              />
            </div>
          )}
        </FormGroup>
      </FormRow>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '.5rem', marginTop: '1rem' }}>
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit">
          {mode === 'edit' ? 'Guardar Cambios' : 'Crear Producto'}
        </Button>
      </div>
    </Form>
  );
};

export default ProductForm;
