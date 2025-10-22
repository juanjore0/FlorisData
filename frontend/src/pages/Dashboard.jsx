import { useState, useMemo, useEffect } from 'react';
import { Button, Card, MetricCard, Table } from '@/components/common';
import { getProducts } from '../api';
import '../styles/Dashboard.css';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const navigate = useNavigate();

  // Solo una declaración de stats como useState
  const [stats, setStats] = useState([
    { id: 1, title: 'Ventas Hoy', value: '$2,450', icon: '💰', color: 'green', change: '+12%', changeType: 'positive' },
    { id: 2, title: 'Pedidos Pendientes', value: '24', icon: '📦', color: 'yellow', change: '+5%', changeType: 'neutral' },
    { id: 3, title: 'Productos', value: '0', icon: '🌸', color: 'blue'},
    { id: 4, title: 'Clientes', value: '89', icon: '👥', color: 'purple', change: '+15', changeType: 'positive' },
    { id: 5, title: 'Inventario Bajo', value: '12', icon: '⚠️', color: 'red', change: '-3', changeType: 'negative' },
    { id: 6, title: 'Ventas Mes', value: '$45,890', icon: '📊', color: 'green', change: '+23%', changeType: 'positive' },
  ]);

  const [recentProducts, setRecentProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Un solo useEffect que carga todo
  // En el useEffect, cuando actualizas las estadísticas:
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoadingProducts(true);
        const products = await getProducts();
        
        // Actualizar solo el número total de productos (sin incremento)
        setStats(prevStats => 
          prevStats.map(stat => {
            if (stat.title === 'Productos') {
              return { 
                ...stat, 
                value: products.length.toString()
                // No agregamos 'change' ni 'changeType'
              };
            }
            return stat;
          })
        );
        
        // Cargar productos recientes
        const recent = products
          .sort((a, b) => {
            if (a.created_at && b.created_at) {
              return new Date(b.created_at) - new Date(a.created_at);
            }
            return b.productid - a.productid;
          })
          .slice(0, 5)
          .map(product => ({
            id: product.productid,
            name: product.productname,
            category: product.category,
            price: product.price,
            created_at: product.created_at
          }));
        
        setRecentProducts(recent);
        
      } catch (error) {
        console.error('Error cargando datos del dashboard:', error);
      } finally {
        setLoadingProducts(false);
      }
    };

    loadDashboardData();
  }, []);

  const productColumns = useMemo(() => ([
    { key: 'name', title: 'Producto' },
    { key: 'category', title: 'Categoría' },
    { key: 'price', title: 'Precio', render: (v) => `$${Number(v).toFixed(2)}` },
    { 
      key: 'created_at', 
      title: 'Agregado', 
      render: (v) => v ? new Date(v).toLocaleDateString() : 'N/A'
    },
  ]), []);

  const actions = (row) => (
    <>
      <Button size="small" variant="primary" onClick={() => navigate('/products')}>
        Editar
      </Button>
    </>
  );

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <p>Bienvenido al sistema de gestión FlorisData</p>
      </div>

      <div className="stats-grid">
        {stats.map((s) => (
          <MetricCard
            key={s.id}
            title={s.title}
            value={s.value}
            change={s.change}
            changeType={s.changeType}
            icon={<span>{s.icon}</span>}
            color={s.color}
          />
        ))}
      </div>

      <div className="dashboard-content">
        <Card padding="medium" shadow="small" className="recent-products">
          <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>Productos Recientes</h2>
            <Button variant="outline" onClick={() => navigate('/products')}>
              Ver todos
            </Button>
          </div>
          
          {loadingProducts ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <p>Cargando productos...</p>
            </div>
          ) : recentProducts.length > 0 ? (
            <Table 
              columns={productColumns} 
              data={recentProducts}
              actions={actions}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
              <p>No hay productos disponibles</p>
              <Button 
                variant="primary" 
                size="small" 
                onClick={() => navigate('/products')}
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
            <Button variant="primary" icon="🛒" onClick={() => navigate('/sales')}>Nueva Venta</Button>
            <Button variant="success" icon="➕" onClick={() => navigate('/products')}>Agregar Producto</Button>
            <Button variant="warning" icon="📋" onClick={() => navigate('/orders')}>Ver Pedidos</Button>
            <Button variant="outline" icon="📈" onClick={() => navigate('/reports')}>Reportes</Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
