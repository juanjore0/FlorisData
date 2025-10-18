import { useState, useEffect } from 'react';
import '../styles/Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState([
    { id: 1, title: 'Ventas Hoy', value: '$2,450', icon: '💰', color: '#667eea', change: '+12%' },
    { id: 2, title: 'Pedidos Pendientes', value: '24', icon: '📦', color: '#f093fb', change: '+5%' },
    { id: 3, title: 'Productos', value: '156', icon: '🌸', color: '#4facfe', change: '+8' },
    { id: 4, title: 'Clientes', value: '89', icon: '👥', color: '#43e97b', change: '+15' },
    { id: 5, title: 'Inventario Bajo', value: '12', icon: '⚠️', color: '#fa709a', change: '-3' },
    { id: 6, title: 'Ventas Mes', value: '$45,890', icon: '📊', color: '#fee140', change: '+23%' }
  ]);

  const [recentProducts, setRecentProducts] = useState([
    { id: 1, name: 'Rosas Rojas', category: 'Flores', stock: 45, price: '$25.00' },
    { id: 2, name: 'Arreglo Premium', category: 'Arreglos', stock: 12, price: '$85.00' },
    { id: 3, name: 'Lirios Blancos', category: 'Flores', stock: 28, price: '$30.00' },
    { id: 4, name: 'Jarrón Cristal', category: 'Accesorios', stock: 8, price: '$45.00' },
    { id: 5, name: 'Orquídeas', category: 'Flores', stock: 15, price: '$55.00' }
  ]);

  const quickActions = [
    { id: 1, title: 'Nueva Venta', icon: '🛒', color: '#667eea' },
    { id: 2, title: 'Agregar Producto', icon: '➕', color: '#43e97b' },
    { id: 3, title: 'Ver Pedidos', icon: '📋', color: '#f093fb' },
    { id: 4, title: 'Reportes', icon: '📈', color: '#4facfe' }
  ];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <p>Bienvenido al sistema de gestión FlorisData</p>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => (
          <div key={stat.id} className="stat-card" style={{ '--card-color': stat.color }}>
            <div className="stat-icon">{stat.icon}</div>
            <div className="stat-content">
              <h3>{stat.title}</h3>
              <p className="stat-value">{stat.value}</p>
              <span className="stat-change">{stat.change}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-content">
        <div className="recent-products">
          <div className="section-header">
            <h2>Productos Recientes</h2>
            <button className="view-all-btn">Ver todos</button>
          </div>
          <div className="products-table">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Stock</th>
                  <th>Precio</th>
                </tr>
              </thead>
              <tbody>
                {recentProducts.map((product) => (
                  <tr key={product.id}>
                    <td><strong>{product.name}</strong></td>
                    <td><span className="category-badge">{product.category}</span></td>
                    <td>{product.stock} unidades</td>
                    <td className="price">{product.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="quick-actions">
          <h2>Acciones Rápidas</h2>
          <div className="actions-grid">
            {quickActions.map((action) => (
              <button 
                key={action.id} 
                className="action-btn"
                style={{ '--btn-color': action.color }}
              >
                <span className="action-icon">{action.icon}</span>
                <span className="action-title">{action.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
