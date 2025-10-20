import { NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { fetchUserData } from '../../api';
import '../../styles/Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const userRole = Number(localStorage.getItem('roleid'));
  const [userData, setUserData] = useState({});

  // Cargar datos del usuario al montar el componente
  useEffect(() => {
    const loadUserData = async () => {
      try {
        // Obtener el user ID del localStorage (guardado en el login)
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        const userId = storedUser.id;

        if (userId) {
          const user = await fetchUserData(userId);
          setUserData(user);
          console.log('Datos del usuario:', user);
        }
      } catch (error) {
        console.error('Error al obtener datos del usuario:', error);
        // Usar datos del localStorage como fallback
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        setUserData(storedUser);
      }
    };

    loadUserData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('token');
    localStorage.removeItem('roleid');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Definir elementos del menú según rol
  const getNavItems = () => {
    // Empleado (3): Ventas y Pedidos
    if (userRole === 3) {
      return [
        { path: '/sales', icon: '💰', label: 'Ventas' },
        { path: '/orders', icon: '📝', label: 'Pedidos' }
      ];
    }
    
    // Admin (1) y Owner (2): todos, incluyendo Ventas
    return [
      { path: '/dashboard', icon: '📊', label: 'Dashboard' },
      { path: '/products', icon: '📦', label: 'Productos' },
      { path: '/inventory', icon: '📋', label: 'Inventario' },
      { path: '/sales', icon: '💰', label: 'Ventas' },
      { path: '/customers', icon: '👥', label: 'Clientes' },
      { path: '/suppliers', icon: '🚚', label: 'Proveedores' },
      { path: '/orders', icon: '📝', label: 'Pedidos' },
      { path: '/alerts', icon: '🔔', label: 'Alertas' }
    ];
  };

  const getRoleName = () => {
    switch(userRole) {
      case 1: return 'Admin';
      case 2: return 'Owner';
      case 3: return 'Empleado';
      default: return 'Usuario';
    }
  };

  const navItems = getNavItems();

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
          <div className="user-avatar">
            {userRole === 1 ? '👨‍💼' : userRole === 2 ? '👑' : '👤'}
          </div>
          <div className="user-details">
            <p className="user-name">{userData.fullname || userData.username || 'Usuario'}</p>
            <p className="user-role">{getRoleName()}</p>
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
