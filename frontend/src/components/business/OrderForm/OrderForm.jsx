import { useState, useEffect, useMemo } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button, Card } from '@/components/common';

const OrderForm = ({ 
  initialValues, 
  onSubmit, 
  onCancel, 
  mode = 'create', 
  customers = [], 
  products = [], 
  locations = [],
  currentUser = {} // 🔒 Nuevo prop
}) => {
  // 🔒 Detectar si es empleado
  const isEmpleado = currentUser?.id_rol === 3;
  
  const [formData, setFormData] = useState({
    id_cliente: '',
    id_sede: '',
    fecha_entrega: '',
    direccion_entrega: '',
    estado: 'Pendiente',
    notas: '',
  });
  
  const [items, setItems] = useState([]);
  const [currentItem, setCurrentItem] = useState({
    id_producto: '',
    cantidad: 1,
    precio_unitario: '',
  });

  // ⭐ useEffect para formatear fecha y cargar datos al editar
  useEffect(() => {
    if (initialValues) {
      let formattedDate = '';
      if (initialValues.fecha_entrega) {
        const date = new Date(initialValues.fecha_entrega);
        formattedDate = date.toISOString().split('T')[0];
      }

      setFormData({
        id_cliente: initialValues.id_cliente || '',
        id_sede: initialValues.id_sede || '',
        fecha_entrega: formattedDate,
        direccion_entrega: initialValues.direccion_entrega || '',
        estado: initialValues.estado || 'Pendiente',
        notas: initialValues.notas || '',
      });
    }
  }, [initialValues]);

  // 🔒 Si es empleado, asignar automáticamente su sede
  useEffect(() => {
    if (isEmpleado && currentUser.id_sede && !initialValues) {
      setFormData(prev => ({ ...prev, id_sede: currentUser.id_sede }));
    }
  }, [isEmpleado, currentUser.id_sede, initialValues]);

  // Cargar detalles de productos al editar
  useEffect(() => {
    if (mode === 'edit' && initialValues?.detalles) {
      setItems(initialValues.detalles.map(d => ({
        id_producto: d.id_producto,
        nombre_producto: d.nombre_producto,
        cantidad: d.cantidad,
        precio_unitario: d.precio_unitario,
      })));
    }
  }, [initialValues, mode]);

  const handleChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleItemChange = (field) => (e) => {
    const value = e.target.value;
    setCurrentItem(prev => {
      const updated = { ...prev, [field]: value };
      
      if (field === 'id_producto' && value) {
        const product = products.find(p => p.id_producto === parseInt(value));
        if (product) {
          updated.precio_unitario = product.precio;
        }
      }
      
      return updated;
    });
  };

  const addItem = () => {
    if (!currentItem.id_producto || !currentItem.cantidad || !currentItem.precio_unitario) {
      alert('Complete todos los campos del producto');
      return;
    }

    const product = products.find(p => p.id_producto === parseInt(currentItem.id_producto));
    
    if (!product) {
      alert('Producto no encontrado');
      return;
    }

    const existingIndex = items.findIndex(item => item.id_producto === currentItem.id_producto);
    
    if (existingIndex >= 0) {
      const updatedItems = [...items];
      updatedItems[existingIndex].cantidad += parseInt(currentItem.cantidad);
      setItems(updatedItems);
    } else {
      setItems([...items, {
        ...currentItem,
        nombre_producto: product.nombre_producto,
        cantidad: parseInt(currentItem.cantidad),
        precio_unitario: parseFloat(currentItem.precio_unitario),
      }]);
    }

    setCurrentItem({
      id_producto: '',
      cantidad: 1,
      precio_unitario: '',
    });
  };

  const removeItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => {
      return sum + (item.cantidad * item.precio_unitario);
    }, 0);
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

    if (!formData.fecha_entrega) {
      alert('Debe especificar fecha de entrega');
      return;
    }

    if (!formData.direccion_entrega || formData.direccion_entrega.trim() === '') {
      alert('Debe especificar la dirección de entrega');
      return;
    }

    if (mode === 'create' && items.length === 0) {
      alert('Debe agregar al menos un producto');
      return;
    }

    const payload = {
      ...formData,
      id_cliente: parseInt(formData.id_cliente),
      id_sede: parseInt(formData.id_sede),
    };

    if (mode === 'create') {
      payload.productos = items.map(item => ({
        id_producto: parseInt(item.id_producto),
        cantidad: item.cantidad,
        precio_unitario: item.precio_unitario,
      }));
    }

    onSubmit(payload);
  };

  return (
    <Form onSubmit={handleSubmit}>
      {/* Primera fila: Cliente, Sede, Fecha, Estado */}
      <FormRow columns={4}>
        <FormGroup>
          <Select
            id="order-customer"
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
              id="order-location"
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
              id="order-location-display"
              label="Sede"
              value={locations.find(l => l.id_sede === formData.id_sede)?.nombre_sede || 'Cargando...'}
              disabled
              readOnly
            />
          )}
        </FormGroup>

        <FormGroup>
          <Input
            id="order-date"
            label="Fecha de Entrega"
            type="date"
            value={formData.fecha_entrega}
            onChange={handleChange('fecha_entrega')}
            min={new Date().toISOString().split('T')[0]}
            required
          />
        </FormGroup>

        <FormGroup>
          <Select
            id="order-status"
            label="Estado"
            value={formData.estado}
            onChange={handleChange('estado')}
            options={[
              { label: 'Pendiente', value: 'Pendiente' },
              { label: 'En Proceso', value: 'En_Proceso' },
              { label: 'Completado', value: 'Completado' }
            ]}
            required
          />
        </FormGroup>
      </FormRow>

      {/* Segunda fila: Dirección de Entrega */}
      <FormRow columns={1}>
        <FormGroup>
          <Input
            id="order-address"
            label="Dirección de Entrega"
            type="text"
            value={formData.direccion_entrega}
            onChange={handleChange('direccion_entrega')}
            placeholder="Dirección completa donde se entregará el pedido..."
            required
          />
        </FormGroup>
      </FormRow>

      {mode === 'create' && (
        <>
          <Card padding="medium" style={{ marginTop: '1rem', backgroundColor: '#f9fafb' }}>
            <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Productos del Pedido</h3>
            
            <FormRow columns={4}>
              <FormGroup style={{ gridColumn: 'span 2' }}>
                <Select
                  id="order-product"
                  label="Producto"
                  value={currentItem.id_producto}
                  onChange={handleItemChange('id_producto')}
                  options={[
                    { label: 'Seleccionar producto...', value: '' },
                    ...(products || []).map(p => ({
                      label: p.nombre_producto,
                      value: p.id_producto
                    }))
                  ]}
                />
              </FormGroup>

              <FormGroup>
                <Input
                  id="order-quantity"
                  label="Cantidad"
                  type="number"
                  min="1"
                  value={currentItem.cantidad}
                  onChange={handleItemChange('cantidad')}
                />
              </FormGroup>

              <FormGroup>
                <Input
                  id="order-price"
                  label="Precio Unit."
                  type="number"
                  step="0.01"
                  min="0"
                  value={currentItem.precio_unitario}
                  onChange={handleItemChange('precio_unitario')}
                />
              </FormGroup>
            </FormRow>

            <Button type="button" variant="secondary" onClick={addItem} style={{ marginTop: '0.5rem' }}>
              ➕ Agregar Producto
            </Button>
          </Card>

          {items.length > 0 && (
            <Card padding="medium" style={{ marginTop: '1rem' }}>
              <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Productos agregados</h3>
              
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
                    <th style={{ padding: '0.75rem' }}>Producto</th>
                    <th style={{ padding: '0.75rem' }}>Cantidad</th>
                    <th style={{ padding: '0.75rem' }}>Precio</th>
                    <th style={{ padding: '0.75rem' }}>Subtotal</th>
                    <th style={{ padding: '0.75rem' }}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '0.75rem' }}>{item.nombre_producto}</td>
                      <td style={{ padding: '0.75rem' }}>{item.cantidad}</td>
                      <td style={{ padding: '0.75rem' }}>${item.precio_unitario.toFixed(2)}</td>
                      <td style={{ padding: '0.75rem' }}>
                        ${(item.cantidad * item.precio_unitario).toFixed(2)}
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <Button 
                          size="small" 
                          variant="danger" 
                          onClick={() => removeItem(index)}
                          type="button"
                        >
                          Eliminar
                        </Button>
                      </td>
                    </tr>
                  ))}
                  <tr style={{ fontWeight: 'bold', fontSize: '1.125rem' }}>
                    <td colSpan="3" style={{ padding: '1rem', textAlign: 'right' }}>
                      TOTAL:
                    </td>
                    <td style={{ padding: '1rem' }}>
                      ${calculateTotal().toFixed(2)}
                    </td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}

      <FormRow columns={1} style={{ marginTop: '1rem' }}>
        <FormGroup>
          <label htmlFor="order-notes">Notas / Descripción del Pedido</label>
          <textarea
            id="order-notes"
            value={formData.notas}
            onChange={handleChange('notas')}
            rows="4"
            placeholder="Detalles específicos, colores, arreglo personalizado, instrucciones especiales..."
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

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit">
          {mode === 'edit' ? 'Guardar Cambios' : `Registrar Pedido${items.length > 0 ? ` ($${calculateTotal().toFixed(2)})` : ''}`}
        </Button>
      </div>
    </Form>
  );
};

export default OrderForm;
