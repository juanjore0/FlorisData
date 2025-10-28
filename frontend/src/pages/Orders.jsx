import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Input, Select, Modal, Table } from '@/components/common';
import OrderForm from '@/components/business/OrderForm';
import OrderDetails from '@/components/business/OrderDetails';
import { 
  getOrders,
  getOrder,
  createOrder,
  updateOrder,
  completeOrder,
  cancelOrder,
  getCustomers,
  getProducts,
  getLocations
} from '@/api';
import '../styles/Orders.css';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEstado, setSelectedEstado] = useState('Todos');
  const [selectedSede, setSelectedSede] = useState('Todas');
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);

  // 🔒 Obtener usuario autenticado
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
      
      const [ordersData, customersData, productsData, locationsData] = await Promise.all([
        getOrders(),
        getCustomers(),
        getProducts(),
        getLocations()
      ]);
      
      setOrders(ordersData);
      setCustomers(customersData);
      setProducts(productsData);
      setLocations(locationsData);
    } catch (error) {
      console.error('❌ Error cargando datos:', error);
      alert('Error al cargar datos: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const bySearch = (
        o.id_pedido?.toString().includes(searchTerm) ||
        o.cliente?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      const byEstado = selectedEstado === 'Todos' || o.estado === selectedEstado;
      const bySede = selectedSede === 'Todas' || o.sede === selectedSede;
      
      return bySearch && byEstado && bySede;
    });
  }, [orders, searchTerm, selectedEstado, selectedSede]);

  const columns = [
    { key: 'id_pedido', title: 'ID Pedido' },
    { key: 'cliente', title: 'Cliente' },
    { key: 'sede', title: 'Sede' },
    { 
      key: 'fecha_entrega', 
      title: 'Fecha Entrega', 
      render: (v, row) => {
        if (row.estado === 'Completado' || row.estado === 'Cancelado') return '-';

        if (!v) return '-';
        
        const [year, month, day] = v.split('-');
        return `${day}/${month}/${year}`;
      }
    },
    { 
      key: 'dias_para_entrega', 
      title: 'Días Restantes',
      render: (v, row) => {
        if (row.estado === 'Completado' || row.estado === 'Cancelado') return '-';

        if (v < 0) return <span style={{ color: '#ef4444' }}>Atrasado ({Math.abs(v)} días)</span>;
        if (v === 0) return <span style={{ color: '#f59e0b' }}>Hoy</span>;
        if (v === 1) return <span style={{ color: '#f59e0b' }}>Mañana</span>;
        return v;
      }
    },
    { 
      key: 'total', 
      title: 'Total', 
      render: (v) => `$${parseFloat(v).toFixed(2)}` 
    },
    { 
      key: 'estado', 
      title: 'Estado', 
      render: (v) => {
        const colors = {
          'Pendiente': 'warning',
          'En_Proceso': 'info',
          'Completado': 'success',
          'Cancelado': 'danger'
        };
        const labels = {
          'Pendiente': 'Pendiente',
          'En_Proceso': 'En Proceso',
          'Completado': 'Completado',
          'Cancelado': 'Cancelado'
        };
        return <span className={`status-badge status-badge--${colors[v]}`}>{labels[v]}</span>;
      }
    },
  ];

  const onCreate = async (payload) => {
    try {
      await createOrder(payload);
      await loadData();
      setShowModal(false);
      alert('Pedido registrado exitosamente');
    } catch (error) {
      console.error('Error creando pedido:', error);
      alert('Error al crear pedido: ' + (error.response?.data?.error || error.message));
    }
  };

  const onEdit = (order) => {
    setEditing(order);
    setShowModal(true);
  };

  const onSaveEdit = async (payload) => {
    try {
      await updateOrder(editing.id_pedido, payload);
      await loadData();
      setEditing(null);
      setShowModal(false);
      alert('Pedido actualizado exitosamente');
    } catch (error) {
      console.error('Error actualizando pedido:', error);
      alert('Error al actualizar pedido: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleViewDetails = async (order) => {
    try {
      const orderDetails = await getOrder(order.id_pedido);
      setSelectedOrder(orderDetails);
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Error cargando detalles:', error);
      alert('Error al cargar detalles: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleCompleteOrder = async (orderId) => {
    if (!window.confirm('¿Marcar pedido como completado? Esto descontará los productos del inventario de la sede registrada.')) {
      return;
    }

    try {
      await completeOrder(orderId);
      await loadData();
      setShowDetailsModal(false);
      alert('Pedido completado exitosamente');
    } catch (error) {
      console.error('Error completando pedido:', error);
      alert('Error al completar pedido: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('¿Está seguro de cancelar este pedido?')) {
      return;
    }

    setCancelLoading(true);

    try {
      await cancelOrder(orderId);
      await loadData();
      setShowDetailsModal(false);
      alert('Pedido cancelado exitosamente');
    } catch (error) {
      console.error('Error cancelando pedido:', error);
      alert('Error al cancelar pedido: ' + (error.response?.data?.error || error.message));
    } finally {
      setCancelLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="orders-page">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando pedidos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <div className="orders-header">
        <h1>Pedidos Personalizados</h1>
        <Button variant="primary" icon="➕" onClick={() => { setEditing(null); setShowModal(true); }}>
          Nuevo Pedido
        </Button>
      </div>

      <Card padding="medium" shadow="small" className="orders-controls">
        <div 
          className="controls-grid" 
          style={{ 
            gridTemplateColumns: isEmpleado ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)' 
          }}
        >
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
                ...activeLocations.map(l => ({ // ✅ Usa activeLocations
                  label: l.nombre_sede,
                  value: l.nombre_sede
                }))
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
              { label: 'Pendiente', value: 'Pendiente' },
              { label: 'En Proceso', value: 'En_Proceso' },
              { label: 'Completado', value: 'Completado' },
              { label: 'Cancelado', value: 'Cancelado' }
            ]} 
          />
        </div>
      </Card>

      <Card padding="medium" shadow="small">
        <Table
          columns={columns}
          data={filteredOrders}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => handleViewDetails(row)}>
                Ver Detalles
              </Button>
              {row.estado !== 'Completado' && row.estado !== 'Cancelado' && (
                <>
                  <Button size="small" variant="primary" onClick={() => onEdit(row)}>
                    Editar
                  </Button>
                  <Button size="small" variant="success" onClick={() => handleCompleteOrder(row.id_pedido)}>
                    Completar
                  </Button>
                  <Button size="small" variant="danger" onClick={() => handleCancelOrder(row.id_pedido)}>
                    Cancelar
                  </Button>
                </>
              )}
            </>
          )}
        />
      </Card>

      <Modal 
        isOpen={showModal} 
        onClose={() => { setShowModal(false); setEditing(null); }} 
        title={editing ? 'Editar Pedido' : 'Nuevo Pedido'}
        size="large"
      >
        <OrderForm
          initialValues={editing || undefined}
          onSubmit={editing ? onSaveEdit : onCreate}
          onCancel={() => { setShowModal(false); setEditing(null); }}
          mode={editing ? 'edit' : 'create'}
          customers={customers}
          products={products}
          locations={activeLocations} // ✅ Pasa activeLocations
          currentUser={usuario}
        />
      </Modal>

      <Modal 
        isOpen={showDetailsModal} 
        onClose={() => setShowDetailsModal(false)} 
        title={`Detalles del Pedido #${selectedOrder?.id_pedido || ''}`}
        size="large"
      >
        {selectedOrder && <OrderDetails order={selectedOrder} />}
      </Modal>
    </div>
  );
};

export default Orders;
