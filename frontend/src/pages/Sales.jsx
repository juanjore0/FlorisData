import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Input, Select, Modal, Table } from '@/components/common';
import SaleForm from '@/components/business/SaleForm';
import SaleDetails from '@/components/business/SaleDetails';
import { 
  getSales,
  getSale,
  createSale,
  cancelSale,
  getCustomers,
  getProducts,
  getLocations
} from '@/api';
import '../styles/Sales.css';

const Sales = () => {
  const [sales, setSales] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSede, setSelectedSede] = useState('Todas');
  const [selectedEstado, setSelectedEstado] = useState('Todos');
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);
  const [loading, setLoading] = useState(false);

  // 🔒 Obtener datos del usuario autenticado
  const usuario = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('usuario') || '{}');
    } catch {
      return {};
    }
  }, []);

  const isEmpleado = usuario.id_rol === 3;

  // ✅ Filtrar solo sedes activas
  const activeLocations = useMemo(() => {
    return locations.filter(location => location.estado === 'Activo');
  }, [locations]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [salesData, customersData, productsData, locationsData] = await Promise.all([
        getSales(),
        getCustomers(),
        getProducts(),
        getLocations()
      ]);
      
      setSales(salesData);
      setCustomers(customersData);
      setProducts(productsData);
      setLocations(locationsData);
    } catch (error) {
      console.error('Error cargando datos:', error);
      alert('Error al cargar datos: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  // 🔒 Filtrado mejorado con sede
  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const bySearch = (
        s.id_venta?.toString().includes(searchTerm) ||
        s.cliente?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      const byEstado = selectedEstado === 'Todos' || s.estado === selectedEstado;
      const bySede = selectedSede === 'Todas' || s.nombre_sede === selectedSede;
      
      return bySearch && byEstado && bySede;
    });
  }, [sales, searchTerm, selectedEstado, selectedSede]);

  const columns = [
    { key: 'id_venta', title: 'ID Venta' },
    { key: 'cliente', title: 'Cliente', render: (v) => v || 'Sin cliente' },
    { key: 'vendedor', title: 'Vendedor' },
    { key: 'nombre_sede', title: 'Sede' },
    { key: 'items_count', title: 'Items' },
    { 
      key: 'total', 
      title: 'Total', 
      render: (v) => `$${parseFloat(v).toFixed(2)}` 
    },
    { key: 'metodo_pago', title: 'Método Pago' },
    { 
      key: 'estado', 
      title: 'Estado', 
      render: (v) => {
        const colors = {
          'Completada': 'success',
          'Cancelada': 'danger'
        };
        return <span className={`status-badge status-badge--${colors[v]}`}>{v}</span>;
      }
    },
    { 
      key: 'fecha_venta', 
      title: 'Fecha', 
      render: (v) => {
        if (!v) return '-';
        
        const [fecha, hora] = String(v).split(' ');
        if (!fecha || !hora) return v;
        
        const [year, month, day] = fecha.split('-');
        const [hour, minute] = hora.split(':');
        
        return `${day}/${month}/${year} ${hour}:${minute}`;
      }
    },
  ];

  const onCreate = async (payload) => {
    try {
      await createSale(payload);
      await loadData();
      setShowModal(false);
      alert('Venta registrada exitosamente');
    } catch (error) {
      console.error('Error creando venta:', error);
      alert('Error al crear venta: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleViewDetails = async (sale) => {
    try {
      const saleDetails = await getSale(sale.id_venta);
      setSelectedSale(saleDetails);
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Error cargando detalles:', error);
      alert('Error al cargar detalles: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleCancelSale = async (saleId) => {
    if (!window.confirm('¿Está seguro de cancelar esta venta? Los productos se devolverán al inventario.')) {
      return;
    }

    try {
      await cancelSale(saleId);
      await loadData();
      setShowDetailsModal(false);
      alert('Venta cancelada exitosamente');
    } catch (error) {
      console.error('Error cancelando venta:', error);
      alert('Error al cancelar venta: ' + (error.response?.data?.error || error.message));
    }
  };

  if (loading) {
    return (
      <div className="sales-page">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando ventas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="sales-page">
      <div className="sales-header">
        <h1>Ventas</h1>
        <Button variant="primary" icon="➕" onClick={() => setShowModal(true)}>
          Nueva Venta
        </Button>
      </div>

      <Card padding="medium" shadow="small" className="sales-controls">
        <div className="controls-grid">
          <Input 
            id="search" 
            label="Buscar" 
            placeholder="Buscar por ID o cliente..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            leftIcon={<span>🔍</span>} 
          />
          
          {/* 🔒 Filtro de sede solo visible para Admin/Gerente */}
          {!isEmpleado && (
            <Select 
              id="sede" 
              label="Sede" 
              value={selectedSede} 
              onChange={(e) => setSelectedSede(e.target.value)} 
              options={[
                { label: 'Todas las sedes', value: 'Todas' },
                ...activeLocations.map(l => ({ label: l.nombre_sede, value: l.nombre_sede })) // ✅ Usa activeLocations
              ]} 
            />
          )}
          
          <Select 
            id="estado" 
            label="Estado" 
            value={selectedEstado} 
            onChange={(e) => setSelectedEstado(e.target.value)} 
            options={[
              { label: 'Todos', value: 'Todos' },
              { label: 'Completada', value: 'Completada' },
              { label: 'Cancelada', value: 'Cancelada' }
            ]} 
          />
        </div>
      </Card>

      <Card padding="medium" shadow="small">
        <Table
          columns={columns}
          data={filteredSales}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => handleViewDetails(row)}>
                Ver Detalles
              </Button>
              {row.estado !== 'Cancelada' && (
                <Button size="small" variant="danger" onClick={() => handleCancelSale(row.id_venta)}>
                  Cancelar
                </Button>
              )}
            </>
          )}
        />
      </Card>

      <Modal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)} 
        title="Nueva Venta"
        size="large"
      >
        <SaleForm
          onSubmit={onCreate}
          onCancel={() => setShowModal(false)}
          customers={customers}
          products={products}
          locations={activeLocations} // ✅ Pasa activeLocations
          currentUser={usuario}
        />
      </Modal>

      <Modal 
        isOpen={showDetailsModal} 
        onClose={() => setShowDetailsModal(false)} 
        title={`Detalles de Venta #${selectedSale?.id_venta || ''}`}
        size="large"
      >
        {selectedSale && <SaleDetails sale={selectedSale} />}
      </Modal>
    </div>
  );
};

export default Sales;
