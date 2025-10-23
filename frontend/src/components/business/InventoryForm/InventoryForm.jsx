import { useState } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button } from '@/components/common';


const DEFAULT_VALUES = {
  id_producto: '',
  id_sede: '',
  id_proveedor: '',
  tipo_movimiento: 'Entrada',
  cantidad: '',
  stock_minimo: 10,
  estado: 'Activo',
  motivo: '',
};


const InventoryForm = ({
  initialValues = DEFAULT_VALUES,
  onSubmit,
  onCancel,
  mode = 'create',
  products = [], // [{id_producto, nombre_producto}]
  locations = [], // [{id_sede, nombre_sede}]
  providers = [], // [{id_proveedor, nombre_completo}]
}) => {
  const [values, setValues] = useState({ ...DEFAULT_VALUES, ...initialValues });
  const [errors, setErrors] = useState({});


  const validate = () => {
    const e = {};
    if (!values.id_producto) e.id_producto = 'Selecciona un producto';
    if (!values.id_sede) e.id_sede = 'Selecciona una sede';
    if (!values.tipo_movimiento) e.tipo_movimiento = 'Selecciona un tipo de movimiento';
    if (values.cantidad === '' || isNaN(Number(values.cantidad)) || Number(values.cantidad) <= 0) {
      e.cantidad = 'Cantidad debe ser mayor a 0';
    }
    if (values.stock_minimo === '' || isNaN(Number(values.stock_minimo)) || Number(values.stock_minimo) < 0) {
      e.stock_minimo = 'Stock mínimo inválido';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };


  const handleChange = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));


  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!validate()) return;
    const payload = {
      id_producto: Number(values.id_producto),
      id_sede: Number(values.id_sede),
      id_proveedor: values.id_proveedor ? Number(values.id_proveedor) : null,
      tipo_movimiento: values.tipo_movimiento,
      cantidad: Number(values.cantidad),
      stock_minimo: Number(values.stock_minimo),
      estado: values.estado,
      motivo: values.motivo || '',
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
            value={values.id_producto}
            onChange={handleChange('id_producto')}
            options={[
              { label: 'Seleccionar…', value: '' },
              ...products.map(p => ({ label: p.nombre_producto, value: p.id_producto }))
            ]}
            error={errors.id_producto}
            required
          />
        </FormGroup>
        <FormGroup>
          <Select
            id="inv-location"
            label="Sede"
            value={values.id_sede}
            onChange={handleChange('id_sede')}
            options={[
              { label: 'Seleccionar…', value: '' },
              ...locations.map(l => ({ label: l.nombre_sede, value: l.id_sede }))
            ]}
            error={errors.id_sede}
            required
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={2}>
        <FormGroup>
          <Select
            id="inv-movement-type"
            label="Tipo de Movimiento"
            value={values.tipo_movimiento}
            onChange={handleChange('tipo_movimiento')}
            options={[
              { label: 'Entrada (Agregar stock)', value: 'Entrada' },
              { label: 'Salida (Venta/Retiro)', value: 'Salida' }
            ]}
            error={errors.tipo_movimiento}
            required
          />
        </FormGroup>
        <FormGroup>
          <Select
            id="inv-provider"
            label="Proveedor (opcional)"
            value={values.id_proveedor || ''}
            onChange={handleChange('id_proveedor')}
            options={[
              { label: 'Sin proveedor', value: '' },
              ...providers.map(pr => ({ label: pr.nombre_completo, value: pr.id_proveedor }))
            ]}
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={2}>
        <FormGroup>
          <Input
            id="inv-quantity"
            label={values.tipo_movimiento === 'Salida' ? 'Cantidad a retirar' : values.tipo_movimiento === 'Ajuste' ? 'Nueva cantidad total' : 'Cantidad a agregar'}
            name="cantidad"
            type="number"
            min="1"
            step="1"
            value={values.cantidad}
            onChange={handleChange('cantidad')}
            error={errors.cantidad}
            required
          />
        </FormGroup>
        <FormGroup>
          <Input
            id="inv-min-stock"
            label="Stock mínimo"
            name="stock_minimo"
            type="number"
            min="0"
            step="1"
            value={values.stock_minimo}
            onChange={handleChange('stock_minimo')}
            error={errors.stock_minimo}
            required
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={1}>
        <FormGroup>
          <Input
            id="inv-motivo"
            label="Motivo del movimiento"
            name="motivo"
            type="text"
            placeholder="Ej: Compra a proveedor, Venta, Inventario físico, etc."
            value={values.motivo}
            onChange={handleChange('motivo')}
          />
        </FormGroup>
      </FormRow>

      <FormRow columns={2}>
        <FormGroup>
          <Select
            id="inv-state"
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
          {mode === 'edit' ? 'Guardar Cambios' : 'Registrar Movimiento'}
        </Button>
      </div>
    </Form>
  );
};


export default InventoryForm;
