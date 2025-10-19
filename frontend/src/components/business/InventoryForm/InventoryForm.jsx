import { useState } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button } from '@/components/common';

const DEFAULT_VALUES = {
  productid: '',
  locationid: '',
  providerid: '',
  quantity: '',
  min_stock: 10,
  state: 'Active',
};

const InventoryForm = ({
  initialValues = DEFAULT_VALUES,
  onSubmit,
  onCancel,
  mode = 'create',
  products = [], // [{productid, productname}]
  locations = [], // [{locationid, location_name}]
  providers = [], // [{providerid, fullname}]
}) => {
  const [values, setValues] = useState({ ...DEFAULT_VALUES, ...initialValues });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!values.productid) e.productid = 'Selecciona un producto';
    if (!values.locationid) e.locationid = 'Selecciona una sede';
    if (values.quantity === '' || isNaN(Number(values.quantity)) || Number(values.quantity) < 0) e.quantity = 'Cantidad inválida';
    if (values.min_stock === '' || isNaN(Number(values.min_stock)) || Number(values.min_stock) < 0) e.min_stock = 'Stock mínimo inválido';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!validate()) return;
    const payload = {
      productid: Number(values.productid),
      locationid: Number(values.locationid),
      providerid: values.providerid ? Number(values.providerid) : null,
      quantity: Number(values.quantity),
      min_stock: Number(values.min_stock),
      state: values.state,
    };
    onSubmit?.(payload);
  };

  return (
    <Form onSubmit={handleSubmit}>
      <FormRow columns={2}>
        <FormGroup>
          <Select
            id="inv-product"
            label="Producto"
            value={values.productid}
            onChange={handleChange('productid')}
            options={[{ label: 'Selecciona…', value: '' }, ...products.map(p => ({ label: p.productname, value: p.productid }))]}
            error={errors.productid}
          />
        </FormGroup>
        <FormGroup>
          <Select
            id="inv-location"
            label="Sede"
            value={values.locationid}
            onChange={handleChange('locationid')}
            options={[{ label: 'Selecciona…', value: '' }, ...locations.map(l => ({ label: l.location_name, value: l.locationid }))]}
            error={errors.locationid}
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={2}>
        <FormGroup>
          <Select
            id="inv-provider"
            label="Proveedor (opcional)"
            value={values.providerid}
            onChange={handleChange('providerid')}
            options={[{ label: 'Ninguno', value: '' }, ...providers.map(pr => ({ label: pr.fullname, value: pr.providerid }))]}
          />
        </FormGroup>
        <FormGroup>
          <Select
            id="inv-state"
            label="Estado"
            value={values.state}
            onChange={handleChange('state')}
            options={[{ label: 'Active', value: 'Active' }, { label: 'Inactive', value: 'Inactive' }]}
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="inv-quantity"
            label="Cantidad"
            type="number"
            value={values.quantity}
            onChange={handleChange('quantity')}
            error={errors.quantity}
            required
          />
        </FormGroup>
        <FormGroup>
          <Input
            id="inv-min-stock"
            label="Stock mínimo"
            type="number"
            value={values.min_stock}
            onChange={handleChange('min_stock')}
            error={errors.min_stock}
            required
          />
        </FormGroup>
      </FormRow>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '.5rem', marginTop: '1rem' }}>
        <Button variant="secondary" type="button" onClick={onCancel}>Cancelar</Button>
        <Button variant="primary" type="submit">{mode === 'edit' ? 'Guardar Cambios' : 'Agregar a inventario'}</Button>
      </div>
    </Form>
  );
};

export default InventoryForm;
