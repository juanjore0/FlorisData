import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import Products from './pages/Products';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Orders from './pages/Orders';
import Suppliers from './pages/Providers';
import Customers from './pages/Customers';
import Appointments from './pages/Appointments';
import Alerts from './pages/Alerts';
import Navbar from './components/layout/Navbar';
import './App.css';

// Componente para rutas protegidas con roles permitidos
const ProtectedRoute = ({ children, allowedRoles }) => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const userRole = Number(localStorage.getItem('roleid'));

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(userRole)) {
    console.log('❌ Acceso DENEGADO - Redirigiendo...');
    if (userRole === 3) {
      return <Navigate to="/ventas" replace />;
    } else if (userRole === 2) {
      return <Navigate to="/dashboard" replace />;
    } else {
      return <Navigate to="/dashboard" replace />;
    }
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
    return <Navigate to="/ventas" replace />; // Empleado → Ventas
  } else {
    return <Navigate to="/dashboard" replace />; // Admin/Propietario → Dashboard
  }
};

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
                      {/* Dashboard - Solo Admin (1) y Propietario (2) */}
                      <Route 
                        path="dashboard" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Dashboard />
                          </ProtectedRoute>
                        } 
                      />

                      {/* Estadísticas - Solo Admin (1) y Propietario (2) */}
                      <Route 
                        path="estadisticas"
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Analytics />
                          </ProtectedRoute>
                        }
                      />

                      {/* Configuración - Solo Admin (1) */}
                      <Route
                        path="configuracion"
                        element={
                          <ProtectedRoute allowedRoles={[1]}> 
                            <Settings />
                          </ProtectedRoute>
                        }
                      />

                      {/* Ventas - Todos los roles */}
                      <Route 
                        path="ventas" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2, 3]}>
                            <Sales />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Pedidos - Todos los roles */}
                      <Route 
                        path="pedidos" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2, 3]}>
                            <Orders />
                          </ProtectedRoute>
                        } 
                      />

                      {/* Citas - Admin y Propietario */}
                      <Route
                        path="citas"
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Appointments />
                          </ProtectedRoute>
                        }
                      />  
                      
                      {/* Productos - Admin y Propietario */}
                      <Route 
                        path="productos" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Products />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Inventario - Admin y Propietario */}
                      <Route 
                        path="inventario" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2, 3]}>
                            <Inventory />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Clientes - Admin y Propietario */}
                      <Route 
                        path="clientes" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Customers />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Proveedores - Admin y Propietario */}
                      <Route 
                        path="proveedores" 
                        element={
                          <ProtectedRoute allowedRoles={[1, 2]}>
                            <Suppliers />
                          </ProtectedRoute>
                        } 
                      />
                      
                      {/* Alertas - Admin y Propietario */}
                      <Route 
                        path="alertas" 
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
