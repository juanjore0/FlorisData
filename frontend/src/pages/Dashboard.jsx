import { useState, useMemo, useEffect } from 'react';
import { Button, Card, MetricCard, Table } from '@/components/common';
import { getProducts, getDashboardStats } from '@/api';
import '../styles/Dashboard.css';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentProducts, setRecentProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🔒 Obtener usuario autenticado
  const usuario = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('usuario') || '{}');
    } catch {
      return {};
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Cargar estadísticas y productos en paralelo
      const [statsData, productsData] = await Promise.all([
        getDashboardStats(),
        getProducts()
      ]);

      setStats(statsData);

      // Cargar productos recientes
      const recent = productsData
        .sort((a, b) => {
          if (a.fecha_creacion && b.fecha_creacion) {
            return new Date(b.fecha_creacion) - new Date(a.fecha_creacion);
          }
          return b.id_producto - a.id_producto;
        })
        .slice(0, 5)
        .map(product => ({
          id: product.id_producto,
          name: product.nombre_producto,
          category: product.categoria || 'Sin categoría',
          price: product.precio,
          created_at: product.fecha_creacion
        }));

      setRecentProducts(recent);
    } catch (error) {
      console.error('Error cargando datos del dashboard:', error);
      alert('Error al cargar datos del dashboard: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const productColumns = useMemo(() => ([
    { key: 'name', title: 'Producto' },
    { key: 'category', title: 'Categoría' },
    { key: 'price', title: 'Precio', render: (v) => `$${Number(v).toFixed(2)}` },
    {
      key: 'created_at',
      title: 'Agregado',
      render: (v) => v ? new Date(v).toLocaleDateString('es-MX') : 'N/A'
    },
  ]), []);

  // Función para formatear dinero
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(value);
  };

  // Función para determinar el tipo de cambio
  const getChangeType = (change) => {
    if (change > 0) return 'positive';
    if (change < 0) return 'negative';
    return 'neutral';
  };

  if (loading) {
    return (
      <div className="dashboard">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <p>Bienvenido al sistema de gestión FlorisData{usuario.nombre ? `, ${usuario.nombre}` : ''}</p>
      </div>

      <div className="stats-grid">
        {/* 1. Ventas Hoy */}
        <MetricCard
          title="Ventas Hoy"
          value={formatCurrency(stats?.ventas_hoy?.total || 0)}
          icon={<span>💰</span>}
          color="green"
        />

        {/* 2. Pedidos Pendientes */}
        <MetricCard
          title="Pedidos Pendientes"
          value={stats?.pedidos_pendientes || 0}
          icon={<span>📦</span>}
          color="yellow"
        />

        {/* 3. Productos */}
        <MetricCard
          title="Productos"
          value={stats?.productos_total || 0}
          icon={<span>🌸</span>}
          color="blue"
        />

        {/* 4. Clientes */}
        <MetricCard
          title="Clientes Activos"
          value={stats?.clientes_total || 0}
          icon={<span>👥</span>}
          color="purple"
        />

        {/* 5. Inventario Bajo */}
        <MetricCard
          title="Inventario Bajo"
          value={stats?.inventario_bajo || 0}
          icon={<span>⚠️</span>}
          color="red"
          changeType={stats?.inventario_bajo > 0 ? 'negative' : 'neutral'}
        />

        {/* 6. Ventas Mes */}
        <MetricCard
          title="Ventas del Mes"
          value={formatCurrency(stats?.ventas_mes?.total || 0)}
          change={stats?.ventas_mes?.cambio !== 0 ? `${stats.ventas_mes.cambio > 0 ? '+' : ''}${stats.ventas_mes.cambio}%` : null}
          changeType={getChangeType(stats?.ventas_mes?.cambio || 0)}
          icon={<span>📊</span>}
          color="green"
        />
      </div>

      <div className="dashboard-content">
        <Card padding="medium" shadow="small" className="recent-products">
          <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>Productos Recientes</h2>
            <Button variant="outline" onClick={() => navigate('/productos')}>
              Ver todos
            </Button>
          </div>
          
          {recentProducts.length > 0 ? (
            <Table 
              columns={productColumns} 
              data={recentProducts}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
              <p>No hay productos disponibles</p>
              <Button 
                variant="primary" 
                size="small" 
                onClick={() => navigate('/productos')}
                style={{ marginTop: '1rem' }}
              >
                Agregar primer producto
              </Button>
            </div>
          )}
        </Card>

        <Card padding="medium" shadow="small" className="quick-actions">
          <h2>Acciones Rápidas</h2>
          <div className="actions-grid">
            <Button variant="primary" icon="🛒" onClick={() => navigate('/ventas')}>
              Nueva Venta
            </Button>
            <Button variant="success" icon="➕" onClick={() => navigate('/productos')}>
              Agregar Producto
            </Button>
            <Button variant="warning" icon="📋" onClick={() => navigate('/pedidos')}>
              Ver Pedidos
            </Button>
            <Button variant="outline" icon="📊" onClick={() => navigate('/analytics')}>
              Analytics
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
