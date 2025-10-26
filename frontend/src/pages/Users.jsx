import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Input, Select, Modal, Table } from '@/components/common';
import UserForm from '@/components/business/UserForm';
import { 
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getRoles,
  getLocations
} from '@/api';
import '../styles/Users.css';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [locations, setLocations] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState('Todos');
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
      const [usersData, rolesData, locationsData] = await Promise.all([
        getUsers(),
        getRoles(),
        getLocations()
      ]);
      
      setUsers(usersData);
      setRoles(rolesData);
      setLocations(locationsData);
    } catch (error) {
      console.error('Error cargando datos:', error);
      alert('Error al cargar datos: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const bySearch = (
        u.id_usuario?.toString().includes(searchTerm) ||
        u.nombre_usuario?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.nombre_completo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.correo?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      const byRole = selectedRole === 'Todos' || u.nombre_rol === selectedRole;
      const byEstado = selectedEstado === 'Todos' || u.estado === selectedEstado;
      return bySearch && byRole && byEstado;
    });
  }, [users, searchTerm, selectedRole, selectedEstado]);

  const columns = [
    { key: 'id_usuario', title: 'ID' },
    { key: 'nombre_usuario', title: 'Usuario' },
    { key: 'nombre_completo', title: 'Nombre Completo' },
    { key: 'correo', title: 'Correo' },
    { key: 'nombre_rol', title: 'Rol' },
    { key: 'nombre_sede', title: 'Sede' },
    { 
      key: 'estado', 
      title: 'Estado', 
      render: (v) => {
        const color = v === 'Activo' ? 'success' : 'secondary';
        return <span className={`status-badge status-badge--${color}`}>{v}</span>;
      }
    },
  ];

  const onCreate = async (payload) => {
    try {
      await createUser(payload);
      await loadData();
      setShowModal(false);
      alert('Usuario creado exitosamente');
    } catch (error) {
      console.error('Error creando usuario:', error);
      alert('Error al crear usuario: ' + (error.response?.data?.error || error.message));
    }
  };

  const onEdit = (user) => {
    setEditing(user);
    setShowModal(true);
  };

  const onSaveEdit = async (payload) => {
    try {
      await updateUser(editing.id_usuario, payload);
      await loadData();
      setEditing(null);
      setShowModal(false);
      alert('Usuario actualizado exitosamente');
    } catch (error) {
      console.error('Error actualizando usuario:', error);
      alert('Error al actualizar usuario: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm('¿Está seguro de desactivar este usuario?')) return;

    try {
      await deleteUser(userId);
      await loadData();
      alert('Usuario desactivado exitosamente');
    } catch (error) {
      console.error('Error eliminando usuario:', error);
      alert('Error al eliminar usuario: ' + (error.response?.data?.error || error.message));
    }
  };

  if (loading) {
    return (
      <div className="users-page">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando usuarios...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="users-page">
      <div className="users-header">
        <h1>Gestión de Usuarios</h1>
        <Button variant="primary" icon="👤" onClick={() => { setEditing(null); setShowModal(true); }}>
          Nuevo Usuario
        </Button>
      </div>

      <Card padding="medium" shadow="small" className="users-controls">
        <div className="controls-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <Input 
            id="search" 
            label="Buscar" 
            placeholder="Buscar por nombre, usuario o correo..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            leftIcon={<span>🔍</span>} 
          />
          
          <Select 
            id="role" 
            label="Rol" 
            value={selectedRole} 
            onChange={(e) => setSelectedRole(e.target.value)} 
            options={[
              { label: 'Todos los Roles', value: 'Todos' },
              ...(roles || []).map(r => ({
                label: r.nombre_rol,
                value: r.nombre_rol
              }))
            ]} 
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
          data={filteredUsers}
          actions={(row) => (
            <>
              <Button size="small" variant="primary" onClick={() => onEdit(row)}>
                Editar
              </Button>
              {row.estado === 'Activo' && (
                <Button size="small" variant="danger" onClick={() => handleDeleteUser(row.id_usuario)}>
                  Desactivar
                </Button>
              )}
            </>
          )}
        />
      </Card>

      <Modal 
        isOpen={showModal} 
        onClose={() => { setShowModal(false); setEditing(null); }} 
        title={editing ? 'Editar Usuario' : 'Nuevo Usuario'}
        size="medium"
      >
        <UserForm
          initialValues={editing || undefined}
          onSubmit={editing ? onSaveEdit : onCreate}
          onCancel={() => { setShowModal(false); setEditing(null); }}
          mode={editing ? 'edit' : 'create'}
          roles={roles}
          locations={locations}
        />
      </Modal>
    </div>
  );
};

export default Users;
