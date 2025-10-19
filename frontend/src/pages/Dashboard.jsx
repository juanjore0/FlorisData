import { useState, useMemo } from 'react';
import { Button, Card, MetricCard, Table } from '@/components/common';
import '../styles/Dashboard.css';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const navigate = useNavigate();

  const [stats] = useState([
    { id: 1, title: 'Ventas Hoy', value: '$2,450', icon: '💰', color: 'green', change: '+12%', changeType: 'positive' },
    { id: 2, title: 'Pedidos Pendientes', value: '24', icon: '📦', color: 'yellow', change: '+5%', changeType: 'neutral' },
    { id: 3, title: 'Productos', value: '156', icon: '🌸', color: 'blue', change: '+8', changeType: 'positive' },
    { id: 4, title: 'Clientes', value: '89', icon: '👥', color: 'purple', change: '+15', changeType: 'positive' },
    { id: 5, title: 'Inventario Bajo', value: '12', icon: '⚠️', color: 'red', change: '-3', changeType: 'negative' },
    { id: 6, title: 'Ventas Mes', value: '$45,890', icon: '📊', color: 'green', change: '+23%', changeType: 'positive' },
  ]);

  const [recentProducts] = useState([
    { id: 1, name: 'Rosas Rojas', category: 'Flores', price: 25.0 },
    { id: 2, name: 'Arreglo Premium', category: 'Arreglos', price: 85.0 },
    { id: 3, name: 'Lirios Blancos', category: 'Flores', price: 30.0 },
    { id: 4, name: 'Jarrón Cristal', category: 'Accesorios', price: 45.0 },
    { id: 5, name: 'Orquídeas', category: 'Flores', price: 55.0 },
  ]);

  const productColumns = useMemo(() => ([
    { key: 'name', title: 'Producto' },
    { key: 'category', title: 'Categoría' },
    { key: 'price', title: 'Precio', render: (v) => `$${Number(v).toFixed(2)}` },
  ]), []);

  const actions = (row) => (
    <>
      <Button size="small" variant="primary">Editar</Button>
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
            <Button variant="outline">Ver todos</Button>
          </div>
          <Table columns={productColumns} data={recentProducts} />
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
