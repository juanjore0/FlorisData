import { useEffect, useState, useMemo } from 'react';
import { Card, Button } from '@/components/common';
import {
  getSalesByMonth,
  getTopProducts,
  getSalesByLocation,
  getOrdersStatus,
  getPaymentMethods,
  getAnalyticsSummary
} from '@/api';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import '../styles/Analytics.css';

const Analytics = () => {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({});
  const [salesByMonth, setSalesByMonth] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [salesByLocation, setSalesByLocation] = useState([]);
  const [ordersStatus, setOrdersStatus] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);

  // 🔒 Obtener usuario autenticado
  const usuario = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('usuario') || '{}');
    } catch {
      return {};
    }
  }, []);

  const isEmpleado = usuario.id_rol === 3;

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const [
        summaryData,
        salesMonthData,
        topProductsData,
        salesLocationData,
        ordersStatusData,
        paymentMethodsData
      ] = await Promise.all([
        getAnalyticsSummary(),
        getSalesByMonth(),
        getTopProducts(),
        getSalesByLocation(),
        getOrdersStatus(),
        getPaymentMethods()
      ]);

      setSummary(summaryData);
      setSalesByMonth(salesMonthData);
      setTopProducts(topProductsData);
      setSalesByLocation(salesLocationData);
      setOrdersStatus(ordersStatusData);
      setPaymentMethods(paymentMethodsData);
    } catch (error) {
      console.error('Error cargando analytics:', error);
      alert('Error al cargar datos de analytics: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  // Colores para gráficas
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];
  const LOCATION_COLORS = ['#3b82f6', '#10b981', '#f59e0b'];

  // Formato de moneda
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(value);
  };

  // Custom tooltip para gráficas de dinero
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          backgroundColor: 'white',
          padding: '10px',
          border: '1px solid #ccc',
          borderRadius: '4px'
        }}>
          <p style={{ margin: 0, fontWeight: 'bold' }}>{label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ margin: '5px 0', color: entry.color }}>
              {entry.name}: {typeof entry.value === 'number' && entry.name.includes('Ingresos') 
                ? formatCurrency(entry.value) 
                : entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Renderizado de labels para gráficas de pie
  const renderCustomLabel = ({ name, percent }) => {
    return `${name} (${(percent * 100).toFixed(0)}%)`;
  };

  if (loading) {
    return (
      <div className="analytics-page">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando datos de analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-page">
      <div className="analytics-header">
        <h1>📊 Dashboard de Análisis</h1>
        <Button variant="secondary" onClick={loadAnalytics}>
          Actualizar Datos
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="analytics-kpi-grid">
        <Card padding="medium" shadow="small" className="kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: '#dbeafe' }}>💰</div>
          <div className="kpi-content">
            <h3>{formatCurrency(summary.ingresos_mes || 0)}</h3>
            <p>Ingresos del Mes</p>
          </div>
        </Card>

        <Card padding="medium" shadow="small" className="kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: '#d1fae5' }}>🛍️</div>
          <div className="kpi-content">
            <h3>{summary.total_ventas || 0}</h3>
            <p>Ventas Completadas</p>
          </div>
        </Card>

        <Card padding="medium" shadow="small" className="kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: '#fed7aa' }}>📦</div>
          <div className="kpi-content">
            <h3>{summary.pedidos_activos || 0}</h3>
            <p>Pedidos Activos</p>
          </div>
        </Card>

        <Card padding="medium" shadow="small" className="kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: '#fecaca' }}>⚠️</div>
          <div className="kpi-content">
            <h3>{summary.productos_bajo_stock || 0}</h3>
            <p>Productos Bajo Stock</p>
          </div>
        </Card>
      </div>

      {/* Primera fila de gráficas */}
      <div className="analytics-charts-row">
        {/* 1. Ventas por Mes (Línea) */}
        <Card padding="medium" shadow="small" className="chart-card">
          <h2>📈 Ventas por Mes (Últimos 12 meses)</h2>
          {salesByMonth.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
              No hay datos disponibles
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={salesByMonth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="mes_label" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="ingresos_totales" 
                  name="Ingresos Totales"
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="total_ventas" 
                  name="Número de Ventas"
                  stroke="#10b981" 
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* 3. Ventas por Sede (Pie) - Solo para Admin/Gerente */}
        {!isEmpleado && (
          <Card padding="medium" shadow="small" className="chart-card">
            <h2>🏢 Ventas por Sede</h2>
            {salesByLocation.length === 0 ? (
              <p style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
                No hay datos disponibles
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={salesByLocation}
                    dataKey="ingresos_totales"
                    nameKey="nombre_sede"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={renderCustomLabel}
                    labelLine={true}
                  >
                    {salesByLocation.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={LOCATION_COLORS[index % LOCATION_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </Card>
        )}
      </div>

      {/* Segunda fila de gráficas */}
      <div className="analytics-charts-row">
        {/* 2. Top Productos (Barras horizontales) */}
        <Card padding="medium" shadow="small" className="chart-card chart-card--full">
          <h2>🌟 Top Productos Más Vendidos</h2>
          {topProducts.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
              No hay datos disponibles
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={400}>
              <BarChart 
                data={topProducts} 
                layout="vertical"
                margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis 
                  type="category" 
                  dataKey="nombre_producto" 
                  width={90}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Bar 
                  dataKey="cantidad_vendida" 
                  name="Cantidad Vendida"
                  fill="#3b82f6" 
                  radius={[0, 4, 4, 0]}
                />
                <Bar 
                  dataKey="ingresos_generados" 
                  name="Ingresos Generados"
                  fill="#10b981" 
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Tercera fila de gráficas */}
      <div className="analytics-charts-row">
        {/* 4. Estado de Pedidos (Dona) */}
        <Card padding="medium" shadow="small" className="chart-card">
          <h2>📋 Estado de Pedidos</h2>
          {ordersStatus.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
              No hay datos disponibles
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={ordersStatus}
                  dataKey="cantidad"
                  nameKey="estado"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  label={renderCustomLabel}
                  labelLine={true}
                >
                  {ordersStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* 6. Métodos de Pago (Circular) */}
        <Card padding="medium" shadow="small" className="chart-card">
          <h2>💳 Métodos de Pago</h2>
          {paymentMethods.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
              No hay datos disponibles
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={paymentMethods}
                  dataKey="total_ingresos"
                  nameKey="metodo_pago"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={renderCustomLabel}
                  labelLine={true}
                >
                  {paymentMethods.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Analytics;
