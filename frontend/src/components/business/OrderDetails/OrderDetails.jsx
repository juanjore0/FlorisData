import { Card } from '@/components/common';

const OrderDetails = ({ order }) => {
  if (!order) return null;

  const statusColors = {
    'Pendiente': '#f59e0b',
    'En_Proceso': '#3b82f6',
    'Completado': '#10b981',
    'Cancelado': '#ef4444'
  };

  const statusLabels = {
    'Pendiente': 'Pendiente',
    'En_Proceso': 'En Proceso',
    'Completado': 'Completado',
    'Cancelado': 'Cancelado'
  };

  // Función para formatear fechas sin conversión de timezone
  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    
    const [fecha, hora] = String(dateString).split(' ');
    if (!fecha) return dateString;
    
    const [year, month, day] = fecha.split('-');
    
    if (!hora) {
      // Solo fecha
      return `${day}/${month}/${year}`;
    }
    
    // Fecha y hora
    const [hour, minute] = hora.split(':');
    return `${day}/${month}/${year} ${hour}:${minute}`;
  };

  return (
    <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
      <Card padding="medium" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>ID Pedido:</strong> #{order.id_pedido}
            </p>
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>Cliente:</strong> {order.cliente}
            </p>
            {order.cliente_telefono && (
              <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
                <strong>Teléfono:</strong> {order.cliente_telefono}
              </p>
            )}
            {order.cliente_correo && (
              <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
                <strong>Email:</strong> {order.cliente_correo}
              </p>
            )}
            {order.cliente_direccion && (
              <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
                <strong>Dirección Cliente:</strong> {order.cliente_direccion}
              </p>
            )}
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>Vendedor:</strong> {order.vendedor}
            </p>
            {/* ✅ SEDE AGREGADA */}
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>Sede:</strong> {order.sede || 'No especificada'}
            </p>
          </div>
          <div>
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>Fecha Pedido:</strong> {formatDateTime(order.fecha_creacion)}
            </p>
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>Fecha Entrega:</strong> {formatDateTime(order.fecha_entrega)}
            </p>
            <p style={{ margin: '0.5rem 0', fontSize: '0.875rem' }}>
              <strong>Estado:</strong>{' '}
              <span style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '9999px',
                backgroundColor: `${statusColors[order.estado]}20`,
                color: statusColors[order.estado],
                fontWeight: '500'
              }}>
                {statusLabels[order.estado]}
              </span>
            </p>
          </div>
        </div>
        
        {/* Dirección de Entrega Destacada */}
        {order.direccion_entrega && (
          <div style={{ 
            marginTop: '1rem', 
            padding: '0.75rem', 
            backgroundColor: '#dbeafe', 
            borderRadius: '0.375rem',
            borderLeft: '4px solid #3b82f6'
          }}>
            <strong style={{ fontSize: '0.875rem', color: '#1e40af' }}>📍 Dirección de Entrega:</strong>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#1e3a8a', fontWeight: '500' }}>
              {order.direccion_entrega}
            </p>
          </div>
        )}
        
        {order.notas && (
          <div style={{ marginTop: '1rem', padding: '0.75rem', backgroundColor: '#f9fafb', borderRadius: '0.375rem' }}>
            <strong style={{ fontSize: '0.875rem' }}>Notas del Pedido:</strong>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#6b7280', whiteSpace: 'pre-wrap' }}>
              {order.notas}
            </p>
          </div>
        )}
      </Card>

      <Card padding="medium">
        <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Productos</h3>
        
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
              <th style={{ padding: '0.75rem' }}>Producto</th>
              <th style={{ padding: '0.75rem', textAlign: 'center' }}>Cantidad</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Precio Unit.</th>
              <th style={{ padding: '0.75rem', textAlign: 'right' }}>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.detalles && order.detalles.map((detalle) => (
              <tr key={detalle.id_detalle} style={{ borderBottom: '1px solid #e5e7eb' }}>
                <td style={{ padding: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    {detalle.url_imagen && (
                      <img 
                        src={detalle.url_imagen} 
                        alt={detalle.nombre_producto}
                        style={{ 
                          width: '40px', 
                          height: '40px', 
                          objectFit: 'cover', 
                          borderRadius: '0.375rem' 
                        }}
                      />
                    )}
                    <span>{detalle.nombre_producto}</span>
                  </div>
                </td>
                <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                  {detalle.cantidad}
                </td>
                <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                  ${parseFloat(detalle.precio_unitario).toFixed(2)}
                </td>
                <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: '500' }}>
                  ${parseFloat(detalle.subtotal).toFixed(2)}
                </td>
              </tr>
            ))}
            
            <tr style={{ fontWeight: 'bold', fontSize: '1.125rem', backgroundColor: '#f9fafb' }}>
              <td colSpan="3" style={{ padding: '1rem', textAlign: 'right' }}>
                TOTAL:
              </td>
              <td style={{ padding: '1rem', textAlign: 'right', color: '#059669' }}>
                ${parseFloat(order.total).toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </Card>
    </div>
  );
};

export default OrderDetails;
