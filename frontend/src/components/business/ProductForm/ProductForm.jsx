import { useState, useEffect } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button } from '@/components/common';

const DEFAULT_VALUES = {
  name: '',
  category: '',
  price: '',
  stock: '',
  status: 'Available',
  imageFile: null,
  imageUrl: '',
};

const ProductForm = ({
  initialValues = DEFAULT_VALUES,
  onSubmit,
  onCancel,
  mode = 'create',
  categories = ['Flores', 'Arreglos', 'Accesorios'],
  showStock = true,
  showStatus = true,
}) => {
  const [values, setValues] = useState({ ...DEFAULT_VALUES, ...initialValues });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setValues({ ...DEFAULT_VALUES, ...initialValues });
    setErrors({});
  }, [initialValues]);

  const validate = () => {
    const e = {};
    if (!values.name?.trim()) e.name = 'Nombre requerido';
    if (!values.category) e.category = 'Selecciona una categoría';
    if (values.price === '' || isNaN(Number(values.price)) || Number(values.price) < 0) {
      e.price = 'Precio inválido';
    }
    if (showStock) {
      if (values.stock === '' || isNaN(Number(values.stock)) || Number(values.stock) < 0) {
        e.stock = 'Stock inválido';
      }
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
      name: values.name,
      category: values.category,
      price: Number(values.price),
      ...(showStock ? { stock: Number(values.stock) } : {}),
      ...(showStatus ? { status: values.status } : {}),
      imageFile: values.imageFile,
      imageUrl: values.imageUrl,
    };
    onSubmit?.(payload);
  };

  return (
    <Form onSubmit={handleSubmit}>
      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="pf-name"
            label="Nombre del Producto"
            value={values.name}
            onChange={handleChange('name')}
            error={errors.name}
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
        {showStock && (
          <FormGroup>
            <Input
              id="pf-stock"
              label="Stock"
              type="number"
              value={values.stock}
              onChange={handleChange('stock')}
              error={errors.stock}
              required
            />
          </FormGroup>
        )}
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
                alt={values.name || 'Vista previa'}
                style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 8, border: '1px solid #e5e7eb' }}
              />
            </div>
          )}
        </FormGroup>
        {showStatus && (
          <FormGroup>
            <Select
              id="pf-status"
              label="Estado"
              value={values.status}
              onChange={handleChange('status')}
              options={[
                { label: 'Disponible', value: 'Available' },
                { label: 'No disponible', value: 'Unavailable' },
              ]}
            />
          </FormGroup>
        )}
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
