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
    // Si es empleado (3) y no tiene permiso, redirigir a sales
    if (userRole === 3) {
      return <Navigate to="/sales" replace />;
    }
    // Para otros roles, redirigir a dashboard
    return <Navigate to="/dashboard" replace />;
  }

  return children;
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
    return <Navigate to="/sales" replace />; // Empleado va a sales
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
                      {/* Dashboard - Solo Admin(1) y Owner(2) */}
                      <Route 
                        path="/dashboard" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Dashboard />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Sales - SOLO para empleados(3) */}
                      <Route 
                        path="/sales" 
                        element={
                          <ProtectedRoute allowedRoles={[3]}>
                            <Sales />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Resto de rutas - Solo Admin(1) y Owner(2) */}
                      <Route 
                        path="/employee" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Employee />
                          </ProtectedRoute>
                        } 
                      />
                      
                      <Route 
                        path="/products" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Products />
                          </ProtectedRoute>
                        } 
                      />
                      
                      <Route 
                        path="/inventory" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Inventory />
                          </ProtectedRoute>
                        } 
                      />
                      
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
                        path="/orders" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Orders />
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