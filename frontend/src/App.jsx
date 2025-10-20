import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Inventory from './pages/Inventory';
import Navbar from './components/layout/Navbar';
import './App.css';

// Componente para rutas protegidas con roles permitidos
const ProtectedRoute = ({ children, allowedRoles = [1, 2, 3] }) => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const userRole = Number(localStorage.getItem('roleid'));

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(userRole)) {
    // Si es empleado (3) sin permiso para la ruta
    if (userRole === 3) {
      // Ahora empleado puede ver Ventas y Pedidos
      return <Navigate to="/sales" replace />;
    }
    // Para otros roles restringidos
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Componente para ruta raíz con verificación de autenticación y redirección por rol
const RootRedirect = () => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const userRole = Number(localStorage.getItem('roleid'));
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  // Redirigir según rol
  if (userRole === 3) {
    return <Navigate to="/sales" replace />; // Empleado a Ventas
  } else {
    return <Navigate to="/dashboard" replace />; // Admin/Owner a Dashboard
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
                      {/* Dashboard - Admin(1) y Owner(2) */}
                      <Route 
                        path="/dashboard" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Dashboard />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Sales - Admin(1), Owner(2) y Employee(3) */}
                      <Route 
                        path="/sales" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2, 3]}>
                            <Sales />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Orders - Admin(1), Owner(2) y Employee(3) */}
                      <Route 
                        path="/orders" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2, 3]}>
                            <Orders />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Products - Admin(1) y Owner(2) */}
                      <Route 
                        path="/products" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Products />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Inventory - Admin(1) y Owner(2) */}
                      <Route 
                        path="/inventory" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Inventory />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Clientes/Proveedores/Alertas - Admin(1) y Owner(2) */}
                      <Route 
                        path="/customers" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Customers />
                          </ProtectedRoute>
                        } 
                      />
                      
                      <Route 
                        path="/suppliers" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Suppliers />
                          </ProtectedRoute>
                        } 
                      />
                      
                      <Route 
                        path="/alerts" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Alerts />
                          </ProtectedRoute>
                        } 
                      />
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