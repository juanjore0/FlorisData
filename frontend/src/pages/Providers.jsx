import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Input, Select, Modal, Table } from '@/components/common';
import ProviderForm from '@/components/business/ProviderForm';
import { 
  getProviders,
  createProvider,
  updateProvider,
  deleteProvider
} from '@/api';
import '../styles/Providers.css';

const Providers = () => {
  const [providers, setProviders] = useState([]);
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
      const data = await getProviders();
      console.log('Providers data:', data);
      setProviders(data);
    } catch (error) {
      console.error('Error cargando proveedores:', error);
      alert('Error al cargar proveedores: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const filteredProviders = useMemo(() => {
    return providers.filter((p) => {
      const byName = (p.nombre_completo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      p.empresa?.toLowerCase().includes(searchTerm.toLowerCase()));
      const byEstado = selectedEstado === 'Todos' || p.estado === selectedEstado;
      return byName && byEstado;
    });
  }, [providers, searchTerm, selectedEstado]);

  const columns = [
    { key: 'nombre_completo', title: 'Nombre Completo' },
    { key: 'empresa', title: 'Empresa', render: (v) => v || '-' },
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
      await createProvider(payload);
      await loadData();
      setShowModal(false);
      alert('Proveedor creado exitosamente');
    } catch (error) {
      console.error('Error creando proveedor:', error);
      alert('Error al crear proveedor: ' + (error.response?.data?.error || error.message));
    }
  };

  const onEdit = (row) => {
    setEditing(row);
    setShowModal(true);
  };

  const onSaveEdit = async (payload) => {
    try {
      await updateProvider(editing.id_proveedor, payload);
      await loadData();
      setEditing(null);
      setShowModal(false);
      alert('Proveedor actualizado exitosamente');
    } catch (error) {
      console.error('Error actualizando proveedor:', error);
      alert('Error al actualizar proveedor: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este proveedor?')) {
      try {
        await deleteProvider(id);
        await loadData();
        alert('Proveedor eliminado exitosamente');
      } catch (error) {
        console.error('Error eliminando proveedor:', error);
        alert('Error al eliminar proveedor: ' + (error.response?.data?.error || error.message));
      }
    }
  };

  if (loading) {
    return (
      <div className="providers-page">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando proveedores...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="providers-page">
      <div className="providers-header">
        <h1>Proveedores</h1>
        <Button variant="primary" icon="➕" onClick={() => { setEditing(null); setShowModal(true); }}>
          Nuevo Proveedor
        </Button>
      </div>

      <Card padding="medium" shadow="small" className="providers-controls">
        <div className="controls-grid">
          <Input 
            id="search" 
            label="Buscar" 
            placeholder="Buscar por nombre o empresa..." 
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
          data={filteredProviders}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary" onClick={() => onEdit(row)}>Editar</Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(row.id_proveedor)}>Eliminar</Button>
            </>
          )}
        />
      </Card>

      <Modal 
        isOpen={showModal} 
        onClose={() => { setShowModal(false); setEditing(null); }} 
        title={editing ? 'Editar Proveedor' : 'Nuevo Proveedor'}
      >
        <ProviderForm
          initialValues={editing || undefined}
          onSubmit={editing ? onSaveEdit : onCreate}
          onCancel={() => { setShowModal(false); setEditing(null); }}
          mode={editing ? 'edit' : 'create'}
        />
      </Modal>
    </div>
  );
};

export default Providers;
