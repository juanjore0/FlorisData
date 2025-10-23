import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Input, Select, Modal, Table } from '@/components/common';
import CustomersForm from '@/components/business/CustomersForm';
import { 
  getCustomers,
  createCustomer,
  updateCustomer,
} from '@/api';
import '../styles/Customers.css';    


const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEstado, setSelectedEstado] = useState('Todos');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getCustomers();
      console.log('Customers data:', data);
      setCustomers(data);
    } catch (error) {
      console.error('Error cargando clientes:', error);
      alert('Error al cargar clientes: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const byName = c.nombre_completo?.toLowerCase().includes(searchTerm.toLowerCase());
      const byEstado = selectedEstado === 'Todos' || c.estado === selectedEstado;
      return byName && byEstado;
    });
  }, [customers, searchTerm, selectedEstado]);  

  const columns = [
    { key: 'id_cliente', title: 'ID Cliente' }, 
    { key: 'nombre_completo', title: 'Nombre Completo' },
    { key: 'telefono', title: 'Teléfono', render: (v) => v || '-' },
    { key: 'correo', title: 'Correo', render: (v) => v || '-' },
    { key: 'direccion', title: 'Dirección', render: (v) => v || '-' },
    { 
      key: 'estado', 
      title: 'Estado', 
      render: (v) => <span className={`status-badge status-badge--${String(v).toLowerCase()}`}>{v}</span> 
    },
  ];

  const onCreate = async (payload) => {
    try {
      await createCustomer(payload);    
      await loadData();
      setShowModal(false);
      alert('Cliente creado exitosamente');    
    } catch (error) {
      console.error('Error creando cliente:', error);
      alert('Error al crear cliente: ' + (error.response?.data?.error || error.message));
    }
  };

  const onEdit = (row) => {
    setEditing(row);
    setShowModal(true);
  };

  const onSaveEdit = async (payload) => {
    try {
      await updateCustomer(editing.id_cliente, payload);   
      await loadData();
      setEditing(null);
      setShowModal(false);
      alert('Cliente actualizado exitosamente');    
    } catch (error) {
      console.error('Error actualizando cliente:', error);
      alert('Error al actualizar cliente: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este cliente?')) {    
      try {
        await deleteCustomer(id);    
        await loadData();
        alert('Cliente eliminado exitosamente');    
      } catch (error) {
        console.error('Error eliminando cliente:', error);
        alert('Error al eliminar cliente: ' + (error.response?.data?.error || error.message));
      }
    }
  };

  if (loading) {
    return (
      <div className="customers-page">   
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando clientes...</p>   
        </div>
      </div>
    );
  }

  return (
    <div className="customers-page">   
      <div className="customers-header">   
        <h1>Clientes</h1>   
        <Button variant="primary" icon="➕" onClick={() => { setEditing(null); setShowModal(true); }}>
          Nuevo Cliente   
        </Button>
      </div>

      <Card padding="medium" shadow="small" className="customers-controls">   
        <div className="controls-grid">
          <Input 
            id="search" 
            label="Buscar" 
            placeholder="Buscar por nombre..."   
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            leftIcon={<span>🔍</span>} 
          />
          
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
        </div>
      </Card>

      <Card padding="medium" shadow="small">
        <Table
          columns={columns}
          data={filteredCustomers} 
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => onEdit(row)}>Editar</Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(row.id_cliente)}>Eliminar</Button>   
            </>
          )}
        />
      </Card>

      <Modal 
        isOpen={showModal} 
        onClose={() => { setShowModal(false); setEditing(null); }} 
        title={editing ? 'Editar Cliente' : 'Nuevo Cliente'}
      >
        <CustomersForm
          initialValues={editing || undefined}
          onSubmit={editing ? onSaveEdit : onCreate}
          onCancel={() => { setShowModal(false); setEditing(null); }}
          mode={editing ? 'edit' : 'create'}
        />
      </Modal>
    </div>
  );
};

export default Customers;
