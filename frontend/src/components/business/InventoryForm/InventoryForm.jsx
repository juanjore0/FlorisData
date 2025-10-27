import { useState, useEffect, useMemo } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button } from '@/components/common';

const DEFAULT_VALUES = {
  id_producto: '',
  id_sede: '',
  id_proveedor: '',
  tipo_movimiento: 'Entrada',
  cantidad: '',
  stock_minimo: '10',
  estado: 'Activo',
  motivo: '',
};

const InventoryForm = ({
  initialValues = DEFAULT_VALUES,
  onSubmit,
  onCancel,
  mode = 'create',
  products = [],
  locations = [],
  providers = [],
  currentUser = {}, // 🔒 Nuevo prop para el usuario autenticado
}) => {
  // 🔒 Detectar si es empleado
  const isEmpleado = currentUser?.id_rol === 3;
  
  const [values, setValues] = useState({
    id_producto: initialValues.id_producto ?? '',
    id_sede: initialValues.id_sede ?? '',
    id_proveedor: initialValues.id_proveedor ?? '',
    tipo_movimiento: initialValues.tipo_movimiento ?? 'Entrada',
    cantidad: initialValues.cantidad ?? '',
    stock_minimo: initialValues.stock_minimo ?? '10',
    estado: initialValues.estado ?? 'Activo',
    motivo: initialValues.motivo ?? '',
  });
  
  const [errors, setErrors] = useState({});

  // 🔒 Si es empleado, asignar automáticamente su sede
  useEffect(() => {
    if (isEmpleado && currentUser.id_sede) {
      setValues(prev => ({ ...prev, id_sede: currentUser.id_sede }));
    }
  }, [isEmpleado, currentUser.id_sede]);

  const validate = () => {
    const e = {};
    
    if (!values.id_producto) e.id_producto = 'Selecciona un producto';
    if (!values.id_sede) e.id_sede = 'Selecciona una sede';
    
    if (mode === 'create' && !values.tipo_movimiento) {
      e.tipo_movimiento = 'Selecciona un tipo de movimiento';
    }
    
    if (values.cantidad === '' || isNaN(Number(values.cantidad)) || Number(values.cantidad) <= 0) {
      e.cantidad = 'Cantidad debe ser mayor a 0';
    }
    
    if (values.stock_minimo === '' || isNaN(Number(values.stock_minimo)) || Number(values.stock_minimo) < 0) {
      e.stock_minimo = 'Stock mínimo inválido';
    }
    
    if (mode === 'edit' && !values.motivo.trim()) {
      e.motivo = 'El motivo es requerido para ediciones';
    }
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (key) => (e) => {
    setValues((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!validate()) return;
    
    const payload = {
      id_producto: Number(values.id_producto),
      id_sede: Number(values.id_sede),
      id_proveedor: values.id_proveedor ? Number(values.id_proveedor) : null,
      cantidad: Number(values.cantidad),
      stock_minimo: Number(values.stock_minimo),
      estado: values.estado,
      motivo: values.motivo || (mode === 'edit' ? 'Edición manual de inventario' : ''),
      // ❌ Ya no enviar id_usuario, el backend lo obtiene del header
    };
    
    if (mode === 'create') {
      payload.tipo_movimiento = values.tipo_movimiento;
    }
    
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
            disabled={mode === 'edit'}
          />
        </FormGroup>
        <FormGroup>
          {/* 🔒 Ocultar selector de sede para empleados */}
          {!isEmpleado ? (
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
              disabled={mode === 'edit'}
            />
          ) : (
            <Input
              id="inv-location-display"
              label="Sede"
              value={locations.find(l => l.id_sede === values.id_sede)?.nombre_sede || 'Cargando...'}
              disabled
              readOnly
            />
          )}
        </FormGroup>
      </FormRow>

      {/* ✅ Tipo de movimiento solo en modo create */}
      {mode === 'create' && (
        <FormRow columns={1}>
          <FormGroup>
            <Select
              id="inv-movement-type"
              label="Tipo de Movimiento"
              value={values.tipo_movimiento}
              onChange={handleChange('tipo_movimiento')}
              options={[
                { label: 'Entrada (Agregar stock)', value: 'Entrada' },
                { label: 'Salida (Venta/Retiro)', value: 'Salida' },
                { label: 'Ajuste (Modificar stock)', value: 'Ajuste' }
              ]}
              error={errors.tipo_movimiento}
              required
            />
          </FormGroup>
        </FormRow>
      )}

      {/* ✅ Proveedor editable en ambos modos */}
      <FormRow columns={1}>
        <FormGroup>
          <Select
            id="inv-provider"
            label={mode === 'edit' ? 'Proveedor' : 'Proveedor (opcional)'}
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
            label={
              mode === 'edit' 
                ? 'Nueva cantidad en stock' 
                : values.tipo_movimiento === 'Salida' 
                  ? 'Cantidad a retirar' 
                  : values.tipo_movimiento === 'Ajuste' 
                    ? 'Nueva cantidad total' 
                    : 'Cantidad a agregar'
            }
            name="cantidad"
            type="number"
            min="0"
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
            label={mode === 'edit' ? 'Motivo del cambio' : 'Motivo del movimiento'}
            name="motivo"
            type="text"
            placeholder={
              mode === 'edit'
                ? 'Ej: Corrección de inventario físico, Cambio de proveedor, etc.'
                : 'Ej: Compra a proveedor, Venta, Inventario físico, etc.'
            }
            value={values.motivo}
            onChange={handleChange('motivo')}
            error={errors.motivo}
            required={mode === 'edit'}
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
