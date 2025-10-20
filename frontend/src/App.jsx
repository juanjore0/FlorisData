import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Inventory from './pages/Inventory';
import Navbar from './components/layout/Navbar';
import './App.css';

// Componente para rutas protegidas
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Componente para ruta raíz con verificación de autenticación
const RootRedirect = () => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const userRole = Number(localStorage.getItem('roleid'));
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  // Redirigir según rol
  if (userRole === 3) {
    return <Navigate to="/employee" replace />;
  } else {
    return <Navigate to="/dashboard" replace />;
  }
};

// Componentes placeholder para las demás rutas
const Sales = () => <div className="page-placeholder"><h1>💰 Ventas</h1><p>Página en desarrollo</p></div>;
const Customers = () => <div className="page-placeholder"><h1>👥 Clientes</h1><p>Página en desarrollo</p></div>;
const Suppliers = () => <div className="page-placeholder"><h1>🚚 Proveedores</h1><p>Página en desarrollo</p></div>;
const Orders = () => <div className="page-placeholder"><h1>📝 Pedidos</h1><p>Página en desarrollo</p></div>;
const Alerts = () => <div className="page-placeholder"><h1>🔔 Alertas</h1><p>Página en desarrollo</p></div>;
const Employee = () => <div className="page-placeholder"><h1>👨‍💼 Panel de Empleado</h1><p>Bienvenido al panel de empleados</p></div>;

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const authStatus = localStorage.getItem('isAuthenticated') === 'true';
    setIsAuthenticated(authStatus);
  }, []);

  return (
    <Router>
      <div className="app">
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={<RootRedirect />} />
          
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <div className="app-layout">
                  <Navbar />
                  <main className="main-content">
                    <Routes>
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/employee" element={<Employee />} />
                      <Route path="/products" element={<Products />} />
                      <Route path="/inventory" element={<Inventory />} />
                      <Route path="/sales" element={<Sales />} />
                      <Route path="/customers" element={<Customers />} />
                      <Route path="/suppliers" element={<Suppliers />} />
                      <Route path="/orders" element={<Orders />} />
                      <Route path="/alerts" element={<Alerts />} />
                    </Routes>
                  </main>
                </div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;