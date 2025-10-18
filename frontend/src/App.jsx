import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Navbar from './components/layout/Navbar';
import './App.css';

// Componente para rutas protegidas
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Componentes placeholder para las demás rutas
const Inventory = () => <div className="page-placeholder"><h1>📋 Inventario</h1><p>Página en desarrollo</p></div>;
const Sales = () => <div className="page-placeholder"><h1>💰 Ventas</h1><p>Página en desarrollo</p></div>;
const Customers = () => <div className="page-placeholder"><h1>👥 Clientes</h1><p>Página en desarrollo</p></div>;
const Suppliers = () => <div className="page-placeholder"><h1>🚚 Proveedores</h1><p>Página en desarrollo</p></div>;
const Orders = () => <div className="page-placeholder"><h1>📝 Pedidos</h1><p>Página en desarrollo</p></div>;
const Alerts = () => <div className="page-placeholder"><h1>🔔 Alertas</h1><p>Página en desarrollo</p></div>;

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
          
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <div className="app-layout">
                  <Navbar />
                  <main className="main-content">
                    <Routes>
                      <Route path="/dashboard" element={<Dashboard />} />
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
