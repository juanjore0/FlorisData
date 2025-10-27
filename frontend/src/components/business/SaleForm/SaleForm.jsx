import { useState, useEffect, useMemo } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button, Card } from '@/components/common';

const SaleForm = ({ onSubmit, onCancel, customers, products, locations, currentUser = {} }) => {
  // 🔒 Detectar si es empleado
  const isEmpleado = currentUser?.id_rol === 3;
  
  const [formData, setFormData] = useState({
    id_cliente: '',
    id_sede: '',
    metodo_pago: 'Efectivo',
    notas: '',
  });

  const [items, setItems] = useState([]);
  const [currentItem, setCurrentItem] = useState({
    id_producto: '',
    cantidad: 1,
    precio_unitario: '',
  });

  // 🔒 Si es empleado, asignar automáticamente su sede
  useEffect(() => {
    if (isEmpleado && currentUser.id_sede) {
      setFormData(prev => ({ ...prev, id_sede: currentUser.id_sede }));
    }
  }, [isEmpleado, currentUser.id_sede]);

  const handleChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleItemChange = (field) => (e) => {
    const value = e.target.value;
    setCurrentItem(prev => {
      const updated = { ...prev, [field]: value };
      
      // Auto-llenar precio cuando se selecciona producto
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
    
    // Verificar si el producto ya está en la lista
    const existingIndex = items.findIndex(item => item.id_producto === currentItem.id_producto);
    
    if (existingIndex >= 0) {
      // Actualizar cantidad si ya existe
      const updatedItems = [...items];
      updatedItems[existingIndex].cantidad += parseInt(currentItem.cantidad);
      setItems(updatedItems);
    } else {
      // Agregar nuevo item
      setItems([...items, {
        ...currentItem,
        nombre_producto: product.nombre_producto,
        cantidad: parseInt(currentItem.cantidad),
        precio_unitario: parseFloat(currentItem.precio_unitario),
      }]);
    }

    // Reset current item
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

    if (!formData.id_sede) {
      alert('Debe seleccionar una sede');
      return;
    }

    if (items.length === 0) {
      alert('Debe agregar al menos un producto');
      return;
    }

    // ✅ PAYLOAD ACTUALIZADO - Ya no envía id_usuario
    const payload = {
      id_cliente: formData.id_cliente || null,
      id_sede: parseInt(formData.id_sede),
      metodo_pago: formData.metodo_pago,
      notas: formData.notas || '',
      items: items.map(item => ({
        id_producto: parseInt(item.id_producto),
        cantidad: item.cantidad,
        precio_unitario: item.precio_unitario,
      })),
    };

    onSubmit(payload);
  };

  return (
    <Form onSubmit={handleSubmit}>
      {/* Información de la venta */}
      <FormRow columns={3}>
        <FormGroup>
          <Select
            id="sale-customer"
            label="Cliente (Opcional)"
            value={formData.id_cliente}
            onChange={handleChange('id_cliente')}
            options={[
              { label: 'Sin cliente', value: '' },
              ...customers.filter(c => c.estado === 'Activo').map(c => ({
                label: `${c.id_cliente} - ${c.nombre_completo}`,
                value: c.id_cliente
              }))
            ]}
          />
        </FormGroup>

        <FormGroup>
          {/* 🔒 Selector condicional de sede */}
          {!isEmpleado ? (
            <Select
              id="sale-location"
              label="Sede"
              value={formData.id_sede}
              onChange={handleChange('id_sede')}
              options={[
                { label: 'Seleccionar sede...', value: '' },
                ...locations.map(l => ({
                  label: l.nombre_sede,
                  value: l.id_sede
                }))
              ]}
              required
            />
          ) : (
            <Input
              id="sale-location-display"
              label="Sede"
              value={locations.find(l => l.id_sede === formData.id_sede)?.nombre_sede || 'Cargando...'}
              disabled
              readOnly
            />
          )}
        </FormGroup>

        <FormGroup>
          <Select
            id="sale-payment"
            label="Método de Pago"
            value={formData.metodo_pago}
            onChange={handleChange('metodo_pago')}
            options={[
              { label: 'Efectivo', value: 'Efectivo' },
              { label: 'Tarjeta', value: 'Tarjeta' },
              { label: 'Transferencia', value: 'Transferencia' }
            ]}
            required
          />
        </FormGroup>
      </FormRow>

      {/* Agregar productos */}
      <Card padding="medium" style={{ marginTop: '1rem', backgroundColor: '#f9fafb' }}>
        <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Agregar Productos</h3>
        
        <FormRow columns={4}>
          <FormGroup style={{ gridColumn: 'span 2' }}>
            <Select
              id="sale-product"
              label="Producto"
              value={currentItem.id_producto}
              onChange={handleItemChange('id_producto')}
              options={[
                { label: 'Seleccionar producto...', value: '' },
                ...products.map(p => ({
                  label: p.nombre_producto,
                  value: p.id_producto
                }))
              ]}
            />
          </FormGroup>

          <FormGroup>
            <Input
              id="sale-quantity"
              label="Cantidad"
              type="number"
              min="1"
              value={currentItem.cantidad}
              onChange={handleItemChange('cantidad')}
            />
          </FormGroup>

          <FormGroup>
            <Input
              id="sale-price"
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

      {/* Lista de productos agregados */}
      {items.length > 0 && (
        <Card padding="medium" style={{ marginTop: '1rem' }}>
          <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Productos en la venta</h3>
          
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

      {/* Notas */}
      <FormRow columns={1} style={{ marginTop: '1rem' }}>
        <FormGroup>
          <label htmlFor="sale-notes">Notas (Opcional)</label>
          <textarea
            id="sale-notes"
            value={formData.notas}
            onChange={handleChange('notas')}
            rows="3"
            placeholder="Instrucciones especiales, comentarios..."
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

      {/* Botones */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit">
          Registrar Venta (${calculateTotal().toFixed(2)})
        </Button>
      </div>
    </Form>
  );
};

export default SaleForm;
