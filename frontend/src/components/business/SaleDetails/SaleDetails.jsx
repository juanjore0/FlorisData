import { Card } from '@/components/common';

const SaleDetails = ({ sale }) => {
  if (!sale) return null;

  const statusColors = {
    'Pendiente': '#f59e0b',
    'Completada': '#10b981',
    'Cancelada': '#ef4444'
  };

  return (
    <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
      <Card padding="medium" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>ID Venta:</strong> #{sale.id_venta}
            </p>
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>Cliente:</strong> {sale.cliente || 'Sin cliente'}
            </p>
            {sale.cliente_telefono && (
              <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
                <strong>Teléfono:</strong> {sale.cliente_telefono}
              </p>
            )}
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>Vendedor:</strong> {sale.vendedor}
            </p>
            {/* ✅ SEDE AGREGADA */}
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>Sede:</strong> {sale.nombre_sede || 'No especificada'}
            </p>
          </div>
          <div>
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>Fecha:</strong> {new Date(sale.fecha_venta).toLocaleString('es-MX')}
            </p>
            <p style={{ margin: '0.5rem 0', color: '#6b7280', fontSize: '0.875rem' }}>
              <strong>Método de Pago:</strong> {sale.metodo_pago}
            </p>
            <p style={{ margin: '0.5rem 0', fontSize: '0.875rem' }}>
              <strong>Estado:</strong>{' '}
              <span style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '9999px',
                backgroundColor: `${statusColors[sale.estado]}20`,
                color: statusColors[sale.estado],
                fontWeight: '500'
              }}>
                {sale.estado}
              </span>
            </p>
          </div>
        </div>
        
        {sale.notas && (
          <div style={{ marginTop: '1rem', padding: '0.75rem', backgroundColor: '#f9fafb', borderRadius: '0.375rem' }}>
            <strong style={{ fontSize: '0.875rem' }}>Notas:</strong>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#6b7280' }}>
              {sale.notas}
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
            {sale.detalles && sale.detalles.map((detalle) => (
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
                ${parseFloat(sale.total).toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </Card>
    </div>
  );
};

export default SaleDetails;
