import { useEffect, useState, useMemo } from 'react';
import { Card, Button, Select } from '@/components/common';
import { useNavigate } from 'react-router-dom';
import { 
  getUpcomingAppointments,
  getLowStock,
  getUpcomingOrders,
  getAlertsSummary,
  getLocations
} from '@/api';
import '../styles/Alerts.css';

const Alerts = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState({});
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [upcomingOrders, setUpcomingOrders] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState('Todas');
  const [loading, setLoading] = useState(false);

  // 🔒 Obtener usuario autenticado
  const usuario = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('usuario') || '{}');
    } catch {
      return {};
    }
  }, []);

  const isEmpleado = usuario.id_rol === 3;

  // ✅ Filtrar solo sedes activas
  const activeLocations = useMemo(() => {
    return locations.filter(location => location.estado === 'Activo');
  }, [locations]);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const [summaryData, appointmentsData, stockData, ordersData, locationsData] = await Promise.all([
        getAlertsSummary(),
        getUpcomingAppointments(),
        getLowStock(),
        getUpcomingOrders(),
        getLocations()
      ]);
      
      setSummary(summaryData);
      setUpcomingAppointments(appointmentsData);
      setLowStock(stockData);
      setUpcomingOrders(ordersData);
      setLocations(locationsData);
    } catch (error) {
      console.error('Error cargando alertas:', error);
      alert('Error al cargar alertas: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  // Filtrar datos por localización usando useMemo
  const filteredAppointments = useMemo(() => {
    if (selectedLocation === 'Todas') return upcomingAppointments;
    return upcomingAppointments.filter(apt => apt.sede === selectedLocation);
  }, [upcomingAppointments, selectedLocation]);

  const filteredLowStock = useMemo(() => {
    if (selectedLocation === 'Todas') return lowStock;
    return lowStock.filter(item => item.sede === selectedLocation);
  }, [lowStock, selectedLocation]);

  const filteredOrders = useMemo(() => {
    if (selectedLocation === 'Todas') return upcomingOrders;
    return upcomingOrders.filter(order => order.sede === selectedLocation);
  }, [upcomingOrders, selectedLocation]);

  // Calcular resumen filtrado
  const filteredSummary = useMemo(() => {
    return {
      upcoming_appointments: filteredAppointments.length,
      low_stock: filteredLowStock.length,
      upcoming_orders: filteredOrders.length
    };
  }, [filteredAppointments, filteredLowStock, filteredOrders]);

  // Función simple para formatear fechas
  const formatDate = (dateString) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      timeZone: 'UTC'
    });
  };

  if (loading) {
    return (
      <div className="alerts-page">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando alertas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="alerts-page">
      <div className="alerts-header">
        <h1>🔔 Centro de Alertas</h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {/* 🔒 Selector de localización solo para Admin/Gerente */}
          {!isEmpleado && (
            <Select
              id="location-filter"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              options={[
                { label: 'Todas las Sedes', value: 'Todas' },
                ...activeLocations.map(l => ({ // ✅ Usa activeLocations
                  label: l.nombre_sede,
                  value: l.nombre_sede
                }))
              ]}
            />
          )}
          <Button variant="secondary" onClick={loadAlerts}>
            Actualizar
          </Button>
        </div>
      </div>

      {/* Resumen de Alertas - Ahora muestra datos filtrados */}
      <div className="alerts-summary">
        <Card padding="medium" shadow="small" className="summary-card summary-card--appointments">
          <div className="summary-icon">📅</div>
          <div className="summary-content">
            <h3>{filteredSummary.upcoming_appointments}</h3>
            <p>Citas Próximas</p>
            {!isEmpleado && (
              <span className="summary-subtitle">
                {selectedLocation === 'Todas' ? 'Todas las sedes' : selectedLocation}
              </span>
            )}
          </div>
        </Card>

        <Card padding="medium" shadow="small" className="summary-card summary-card--stock">
          <div className="summary-icon">📦</div>
          <div className="summary-content">
            <h3>{filteredSummary.low_stock}</h3>
            <p>Productos Bajo Stock</p>
            {!isEmpleado && (
              <span className="summary-subtitle">
                {selectedLocation === 'Todas' ? 'Todas las sedes' : selectedLocation}
              </span>
            )}
          </div>
        </Card>

        <Card padding="medium" shadow="small" className="summary-card summary-card--orders">
          <div className="summary-icon">🚚</div>
          <div className="summary-content">
            <h3>{filteredSummary.upcoming_orders}</h3>
            <p>Pedidos Próximos</p>
            {!isEmpleado && (
              <span className="summary-subtitle">
                {selectedLocation === 'Todas' ? 'Todas las sedes' : selectedLocation}
              </span>
            )}
          </div>
        </Card>
      </div>

      {/* Citas Próximas */}
      <Card padding="medium" shadow="small" className="alert-section">
        <div className="section-header">
          <h2>📅 Citas Próximas</h2>
          <Button size="small" variant="secondary" onClick={() => navigate('/citas')}>
            Ver Todas
          </Button>
        </div>
        
        {filteredAppointments.length === 0 ? (
          <p className="empty-message">
            ✅ No hay citas programadas para los próximos 7 días
            {!isEmpleado && selectedLocation !== 'Todas' && ` en ${selectedLocation}`}
          </p>
        ) : (
          <div className="alert-list">
            {filteredAppointments.map((apt) => (
              <div key={apt.id_cita} className="alert-item alert-item--appointment">
                <div className="alert-item-icon">📅</div>
                <div className="alert-item-content">
                  <h4>{apt.titulo}</h4>
                  <p><strong>Cliente:</strong> {apt.cliente} • {apt.cliente_telefono}</p>
                  <p><strong>Sede:</strong> {apt.sede}</p>
                  <div className="alert-item-footer">
                    <span className="alert-date">
                      {formatDate(apt.fecha_cita)} • {apt.hora_cita}
                    </span>
                    <span className={`alert-badge ${apt.dias_restantes === 0 ? 'alert-badge--urgent' : 'alert-badge--warning'}`}>
                      {apt.dias_restantes === 0 ? 'Hoy' : apt.dias_restantes === 1 ? 'Mañana' : `En ${apt.dias_restantes} días`}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Productos con Bajo Stock */}
      <Card padding="medium" shadow="small" className="alert-section">
        <div className="section-header">
          <h2>📦 Productos con Bajo Stock</h2>
          <Button size="small" variant="secondary" onClick={() => navigate('/inventario')}>
            Ver Inventario
          </Button>
        </div>
        
        {filteredLowStock.length === 0 ? (
          <p className="empty-message">
            ✅ Todos los productos tienen stock suficiente
            {!isEmpleado && selectedLocation !== 'Todas' && ` en ${selectedLocation}`}
          </p>
        ) : (
          <div className="alert-list">
            {filteredLowStock.map((item) => (
              <div key={item.id_inventario} className="alert-item alert-item--stock">
                <div className="alert-item-icon">⚠️</div>
                <div className="alert-item-content">
                  <h4>{item.nombre_producto}</h4>
                  <p><strong>Sede:</strong> {item.sede}</p>
                  <div className="alert-item-footer">
                    <span className="stock-info">
                      Stock: <strong>{item.stock_actual}</strong> / Mínimo: <strong>{item.stock_minimo}</strong>
                    </span>
                    <span className="alert-badge alert-badge--danger">
                      Faltan {item.faltante} unidades
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Pedidos Próximos */}
      <Card padding="medium" shadow="small" className="alert-section">
        <div className="section-header">
          <h2>🚚 Pedidos Próximos a Entregar</h2>
          <Button size="small" variant="secondary" onClick={() => navigate('/pedidos')}>
            Ver Pedidos
          </Button>
        </div>
        
        {filteredOrders.length === 0 ? (
          <p className="empty-message">
            ✅ No hay pedidos pendientes para los próximos 7 días
            {!isEmpleado && selectedLocation !== 'Todas' && ` en ${selectedLocation}`}
          </p>
        ) : (
          <div className="alert-list">
            {filteredOrders.map((order) => (
              <div key={order.id_pedido} className="alert-item alert-item--order">
                <div className="alert-item-icon">🚚</div>
                <div className="alert-item-content">
                  <h4>{order.titulo}</h4>
                  <p><strong>Cliente:</strong> {order.cliente} • {order.cliente_telefono}</p>
                  <p><strong>Sede:</strong> {order.sede}</p>
                  <p><strong>Dirección:</strong> {order.direccion_entrega}</p>
                  <div className="alert-item-footer">
                    <span className="alert-date">
                      Entrega: {formatDate(order.fecha_entrega)}
                    </span>
                    <div>
                      <span className="order-total">Total: ${parseFloat(order.total).toFixed(2)}</span>
                      <span className={`alert-badge ${order.dias_restantes === 0 ? 'alert-badge--urgent' : 'alert-badge--warning'}`}>
                        {order.dias_restantes === 0 ? 'Hoy' : order.dias_restantes === 1 ? 'Mañana' : `En ${order.dias_restantes} días`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default Alerts;
