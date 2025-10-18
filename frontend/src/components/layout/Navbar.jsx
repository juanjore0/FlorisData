import { NavLink, useNavigate } from 'react-router-dom';
import '../../styles/Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    navigate('/login');
  };

  const navItems = [
    { path: '/dashboard', icon: '📊', label: 'Dashboard' },
    { path: '/products', icon: '📦', label: 'Productos' },
    { path: '/inventory', icon: '📋', label: 'Inventario' },
    { path: '/sales', icon: '💰', label: 'Ventas' },
    { path: '/customers', icon: '👥', label: 'Clientes' },
    { path: '/suppliers', icon: '🚚', label: 'Proveedores' },
    { path: '/orders', icon: '📝', label: 'Pedidos' },
    { path: '/alerts', icon: '🔔', label: 'Alertas' }
  ];

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div className="brand-logo">🌸</div>
        <div className="brand-text">
          <h2>FlorisData</h2>
          <p>Gestión Floristería</p>
        </div>
      </div>

      <ul className="navbar-menu">
        {navItems.map((item) => (
          <li key={item.path}>
            <NavLink 
              to={item.path} 
              className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="navbar-footer">
        <div className="user-info">
          <div className="user-avatar">👤</div>
          <div className="user-details">
            <p className="user-name">Administrador</p>
            <p className="user-role">Admin</p>
          </div>
        </div>
        <button className="logout-btn" onClick={handleLogout}>
          🚪 Salir
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
