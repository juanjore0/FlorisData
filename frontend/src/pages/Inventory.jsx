import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Input, Select, Modal, Table } from '@/components/common';
import InventoryForm from '@/components/business/InventoryForm';
import { 
  getInventory, 
  createInventoryMovement,  
  getInventoryMovements,    
  updateInventoryItem, 
  deleteInventoryItem,
  getProducts,
  getLocations,
  getProviders
} from '@/api';
import '../styles/Inventory.css';

const Inventory = () => {
  const [inventory, setInventory] = useState([]);
  const [movements, setMovements] = useState([]);  
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [providers, setProviders] = useState([]);
  
  const [view, setView] = useState('stock');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSede, setSelectedSede] = useState('Todas');
  const [selectedEstado, setSelectedEstado] = useState('Todos');
  const [selectedMovementType, setSelectedMovementType] = useState('Todos');

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);

  // 🔒 Obtener usuario autenticado
  const usuario = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('usuario') || '{}');
    } catch {
      return {};
    }
  }, []);

  const isEmpleado = usuario.id_rol === 3;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [invData, movData, prodData, locData, provData] = await Promise.all([
        getInventory(),
        getInventoryMovements(),
        getProducts(),
        getLocations(),
        getProviders()
      ]);
      
      setInventory(invData);
      setMovements(movData);   
      setProducts(prodData);
      setLocations(locData);
      setProviders(provData);
    } catch (error) {
      console.error('Error cargando datos:', error);
      alert('Error al cargar datos de inventario: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const filteredInventory = useMemo(() => {
    return inventory.filter((i) => {
      const byName = i.nombre_producto?.toLowerCase().includes(searchTerm.toLowerCase());
      const bySede = selectedSede === 'Todas' || i.nombre_sede === selectedSede;
      const byEstado = selectedEstado === 'Todos' || i.estado === selectedEstado;
      return byName && bySede && byEstado;
    });
  }, [inventory, searchTerm, selectedSede, selectedEstado]);

  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      const byName = m.nombre_producto?.toLowerCase().includes(searchTerm.toLowerCase());
      const bySede = selectedSede === 'Todas' || m.nombre_sede === selectedSede;
      const byType = selectedMovementType === 'Todos' || m.tipo_movimiento === selectedMovementType;
      return byName && bySede && byType;
    });
  }, [movements, searchTerm, selectedSede, selectedMovementType]);

  const inventoryColumns = [
    { key: 'nombre_producto', title: 'Producto' },
    { key: 'nombre_sede', title: 'Sede' },
    { key: 'proveedor', title: 'Proveedor', render: (v) => v || 'Sin proveedor' },
    { key: 'cantidad', title: 'Cantidad', render: (v) => <span className={Number(v) < 10 ? 'low-stock' : ''}>{v}</span> },
    { key: 'stock_minimo', title: 'Stock Mínimo' },
    { key: 'estado', title: 'Estado', render: (v) => <span className={`status-badge status-badge--${String(v).toLowerCase()}`}>{v}</span> },
  ];

  const movementColumns = [
    { key: 'nombre_producto', title: 'Producto' },
    { key: 'nombre_sede', title: 'Sede' },
    { key: 'proveedor', title: 'Proveedor', render: (v) => v || 'Sin proveedor' },   
    { 
      key: 'tipo_movimiento', 
      title: 'Tipo', 
      render: (v) => {
        const colors = {
          'Entrada': 'success',
          'Salida': 'danger',
          'Ajuste': 'warning',
          'Eliminación': 'default'
        };
        return <span className={`status-badge status-badge--${colors[v] || 'default'}`}>{v}</span>;
      }
    },
    { key: 'cantidad', title: 'Cantidad' },
    { key: 'cantidad_anterior', title: 'Cant. Anterior' },
    { key: 'cantidad_nueva', title: 'Cant. Nueva' },
    { key: 'motivo', title: 'Motivo', render: (v) => v || '-' },
    { key: 'usuario', title: 'Usuario' },
    { key: 'fecha_movimiento', title: 'Fecha', render: (v) => new Date(v).toLocaleString('es-MX') },
  ];

  const onCreate = async (payload) => {
    try {
      await createInventoryMovement(payload);   
      await loadData();
      setShowModal(false);
      alert('Movimiento registrado exitosamente');
    } catch (error) {
      console.error('Error creando movimiento:', error);
      alert('Error al registrar movimiento: ' + (error.response?.data?.error || error.message));
    }
  };

  const onEdit = (row) => { 
    setEditing(row); 
    setShowModal(true); 
  };

  const onSaveEdit = async (payload) => {
    try {
      await updateInventoryItem(editing.id_inventario, payload);
      await loadData();
      setEditing(null);
      setShowModal(false);
      alert('Inventario actualizado exitosamente');
    } catch (error) {
      console.error('Error actualizando inventario:', error);
      alert('Error al actualizar inventario: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('⚠️ ¿Estás seguro? Esta acción es permanente y se registrará en el historial.')) {
      try {
        await deleteInventoryItem(id);
        await loadData();
        alert('Inventario eliminado exitosamente');
      } catch (error) {
        console.error('Error eliminando inventario:', error);
        alert('Error al eliminar inventario: ' + (error.response?.data?.error || error.message));
      }
    }
  };

  if (loading) {
    return (
      <div className="inventory-page">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando inventario...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="inventory-page">
      <div className="inventory-header">
        <h1>Inventario</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button 
            variant={view === 'stock' ? 'primary' : 'secondary'}
            onClick={() => setView('stock')}
          >
            📦 Stock Actual
          </Button>
          <Button 
            variant={view === 'movements' ? 'primary' : 'secondary'}
            onClick={() => setView('movements')}
          >
            📊 Historial de Movimientos
          </Button>
          <Button variant="primary" icon="➕" onClick={() => { setEditing(null); setShowModal(true); }}>
            Registrar Movimiento
          </Button>
        </div>
      </div>

      <Card padding="medium" shadow="small" className="inventory-controls">
        <div className="controls-grid">
          <Input 
            id="search" 
            label="Buscar" 
            placeholder="Buscar productos..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            leftIcon={<span>🔍</span>} 
          />
          
          {/* 🔒 Ocultar selector de sedes si es empleado (ya viene filtrado del backend) */}
          {!isEmpleado && (
            <Select 
              id="sede" 
              label="Sede" 
              value={selectedSede} 
              onChange={(e) => setSelectedSede(e.target.value)} 
              options={[
                { label: 'Todas', value: 'Todas' },
                ...locations.map(l => ({ label: l.nombre_sede, value: l.nombre_sede }))
              ]} 
            />
          )}
          
          {view === 'stock' ? (
            <Select 
              id="estado" 
              label="Estado" 
              value={selectedEstado} 
              onChange={(e) => setSelectedEstado(e.target.value)} 
              options={[
                { label: 'Todos', value: 'Todos' },
                { label: 'Activo', value: 'Activo' },
                { label: 'Inactivo', value: 'Inactivo' }
              ]} 
            />
          ) : (
            <Select 
              id="movement-type" 
              label="Tipo de Movimiento" 
              value={selectedMovementType} 
              onChange={(e) => setSelectedMovementType(e.target.value)} 
              options={[
                { label: 'Todos', value: 'Todos' },
                { label: 'Entrada', value: 'Entrada' },
                { label: 'Salida', value: 'Salida' },
                { label: 'Ajuste', value: 'Ajuste' },
                { label: 'Eliminación', value: 'Eliminación' }
              ]} 
            />
          )}
        </div>
      </Card>

      <Card padding="medium" shadow="small">
        {view === 'stock' ? (
          <Table
            columns={inventoryColumns}
            data={filteredInventory}
            actions={(row) => (
              <>
                <Button size="small" variant="secondary" onClick={() => onEdit(row)}>
                  Editar
                </Button>
                <Button size="small" variant="danger" onClick={() => handleDelete(row.id_inventario)}>
                  Eliminar
                </Button>
              </>
            )}
          />
        ) : (
          <Table
            columns={movementColumns}
            data={filteredMovements}
          />
        )}
      </Card>

      <Modal 
        isOpen={showModal} 
        onClose={() => { setShowModal(false); setEditing(null); }} 
        title={editing ? 'Editar Inventario' : 'Registrar Movimiento'}
      >
        <InventoryForm
          initialValues={editing || undefined}
          onSubmit={editing ? onSaveEdit : onCreate}
          onCancel={() => { setShowModal(false); setEditing(null); }}
          mode={editing ? 'edit' : 'create'}
          products={products}
          locations={locations}
          providers={providers.filter(p => p.estado === 'Activo')}
          currentUser={usuario} // 🔒 Pasar usuario para que InventoryForm oculte selector de sedes
        />
      </Modal>
    </div>
  );
};

export default Inventory;
