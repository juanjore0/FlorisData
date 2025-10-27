import { NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { fetchUserData } from '../../api';
import '../../styles/Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const userRole = Number(localStorage.getItem('id_rol'));
  const [userData, setUserData] = useState({});

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const storedUser = JSON.parse(localStorage.getItem('usuario') || '{}');
        const userId = storedUser.id_usuario;

        if (userId) {
          const user = await fetchUserData(userId);
          setUserData(user);
        }
      } catch (error) {
        console.error('Error al obtener datos del usuario:', error);
        const storedUser = JSON.parse(localStorage.getItem('usuario') || '{}');
        setUserData(storedUser);
      }
    };

    loadUserData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('token');
    localStorage.removeItem('id_rol');
    localStorage.removeItem('usuario');
    navigate('/login');
  };

  // Definir elementos del menú según rol
  const getNavItems = () => {
    // Empleado (3)
    if (userRole === 3) {
      return [
        { path: '/inventario', icon: '📋', label: 'Inventario' },
        { path: '/ventas', icon: '💰', label: 'Ventas' },
        { path: '/pedidos', icon: '📝', label: 'Pedidos' },
        { path: '/citas', icon: '📅', label: 'Citas' },
        { path: '/alertas', icon: '🔔', label: 'Alertas' },
        { path: '/clientes', icon: '👥', label: 'Clientes' }
      ];
    }

    // Propietario (2)
    if (userRole === 2) {
      return [
        { path: '/dashboard', icon: '📊', label: 'Dashboard' },
        { path: '/estadisticas', icon: '📈', label: 'Estadísticas' },
        { path: '/productos', icon: '📦', label: 'Productos' },
        { path: '/inventario', icon: '📋', label: 'Inventario' },
        { path: '/ventas', icon: '💰', label: 'Ventas' },
        { path: '/clientes', icon: '👥', label: 'Clientes' },
        { path: '/proveedores', icon: '🚚', label: 'Proveedores' },
        { path: '/pedidos', icon: '📝', label: 'Pedidos' },
        { path: '/citas', icon: '📅', label: 'Citas' },
        { path: '/alertas', icon: '🔔', label: 'Alertas' }
      ];
    }

    // Admin (1)
    return [
      { path: '/dashboard', icon: '📊', label: 'Dashboard' },
      { path: '/estadisticas', icon: '📈', label: 'Estadísticas' },
      { path: '/configuracion', icon: '⚙️', label: 'Configuración' },
      { path: '/productos', icon: '📦', label: 'Productos' },
      { path: '/inventario', icon: '📋', label: 'Inventario' },
      { path: '/ventas', icon: '💰', label: 'Ventas' },
      { path: '/clientes', icon: '👥', label: 'Clientes' },
      { path: '/proveedores', icon: '🚚', label: 'Proveedores' },
      { path: '/pedidos', icon: '📝', label: 'Pedidos' },
      { path: '/citas', icon: '📅', label: 'Citas' },
      { path: '/alertas', icon: '🔔', label: 'Alertas' }
    ];
  };

  const getRoleName = () => {
    switch (userRole) {
      case 1: return 'Administrador';
      case 2: return 'Propietario';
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
            <p className="user-name">
              {userData.nombre_completo || userData.nombre_usuario || 'Usuario'}
            </p>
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
