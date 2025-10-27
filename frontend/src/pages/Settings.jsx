import { useEffect, useState, useMemo } from 'react';
import { Button, Card, Input, Select, Modal, Table } from '@/components/common';
import UserForm from '@/components/business/UserForm';
import LocationForm from '@/components/business/LocationForm';
import CategoryForm from '@/components/business/CategoryForm';
import { 
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getRoles,
  getLocations,
  createLocation,
  updateLocation,
  deleteLocation,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from '@/api';
import '../styles/Settings.css';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('usuarios');
  
  // Estados comunes
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  
  // Estados para Usuarios
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [searchUser, setSearchUser] = useState('');
  const [selectedRole, setSelectedRole] = useState('Todos');
  const [selectedEstadoUser, setSelectedEstadoUser] = useState('Activo');
  
  // Estados para Sedes
  const [locations, setLocations] = useState([]);
  const [searchLocation, setSearchLocation] = useState('');
  const [selectedEstadoLocation, setSelectedEstadoLocation] = useState('Activo');
  
  // Estados para Categorías
  const [categories, setCategories] = useState([]);
  const [searchCategory, setSearchCategory] = useState('');
  const [selectedEstadoCategory, setSelectedEstadoCategory] = useState('Activo');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersData, rolesData, locationsData, categoriesData] = await Promise.all([
        getUsers(),
        getRoles(),
        getLocations(),
        getCategories()
      ]);
  
      setUsers(usersData);
      setRoles(rolesData);
      setLocations(locationsData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error cargando datos:', error);
      alert('Error al cargar datos: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  // ============= USUARIOS =============
  const filteredUsers = useMemo(() => {
    return users
      .filter((u) => {
        const bySearch = (
          u.id_usuario?.toString().includes(searchUser) ||
          u.nombre_usuario?.toLowerCase().includes(searchUser.toLowerCase()) ||
          u.nombre_completo?.toLowerCase().includes(searchUser.toLowerCase()) ||
          u.correo?.toLowerCase().includes(searchUser.toLowerCase())
        );
        const byRole = selectedRole === 'Todos' || u.nombre_rol === selectedRole;
        const byEstado = selectedEstadoUser === 'Todos' || u.estado === selectedEstadoUser;
        return bySearch && byRole && byEstado;
      })
      .sort((a, b) => {
        // ✅ Ordenar: Activos primero, luego Inactivos
        if (a.estado === 'Activo' && b.estado !== 'Activo') return -1;
        if (a.estado !== 'Activo' && b.estado === 'Activo') return 1;
        // Si tienen el mismo estado, ordenar alfabéticamente por nombre
        return (a.nombre_completo || '').localeCompare(b.nombre_completo || '');
      });
  }, [users, searchUser, selectedRole, selectedEstadoUser]);

  const userColumns = [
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

  const handleCreateUser = async (payload) => {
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

  const handleUpdateUser = async (payload) => {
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

  // ============= SEDES =============
  const filteredLocations = useMemo(() => {
    return locations
      .filter((l) => {
        const bySearch = (
          l.nombre_sede?.toLowerCase().includes(searchLocation.toLowerCase()) ||
          l.direccion?.toLowerCase().includes(searchLocation.toLowerCase())
        );
        const byEstado = selectedEstadoLocation === 'Todos' || l.estado === selectedEstadoLocation;
        return bySearch && byEstado;
      })
      .sort((a, b) => {
        // ✅ Ordenar: Activos primero, luego Inactivos
        if (a.estado === 'Activo' && b.estado !== 'Activo') return -1;
        if (a.estado !== 'Activo' && b.estado === 'Activo') return 1;
        // Si tienen el mismo estado, ordenar alfabéticamente por nombre
        return (a.nombre_sede || '').localeCompare(b.nombre_sede || '');
      });
  }, [locations, searchLocation, selectedEstadoLocation]);

  const locationColumns = [
    { key: 'id_sede', title: 'ID' },
    { key: 'nombre_sede', title: 'Nombre' },
    { key: 'direccion', title: 'Dirección' },
    { key: 'telefono', title: 'Teléfono' },
    { 
      key: 'estado', 
      title: 'Estado', 
      render: (v) => {
        const color = v === 'Activo' ? 'success' : 'secondary';
        return <span className={`status-badge status-badge--${color}`}>{v}</span>;
      }
    },
  ];

  const handleCreateLocation = async (payload) => {
    try {
      await createLocation(payload);
      await loadData();
      setShowModal(false);
      alert('Sede creada exitosamente');
    } catch (error) {
      console.error('Error creando sede:', error);
      alert('Error al crear sede: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleUpdateLocation = async (payload) => {
    try {
      await updateLocation(editing.id_sede, payload);
      await loadData();
      setEditing(null);
      setShowModal(false);
      alert('Sede actualizada exitosamente');
    } catch (error) {
      console.error('Error actualizando sede:', error);
      alert('Error al actualizar sede: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteLocation = async (locationId) => {
    if (!confirm('¿Está seguro de desactivar esta sede?')) return;
    try {
      await deleteLocation(locationId);
      await loadData();
      alert('Sede desactivada exitosamente');
    } catch (error) {
      console.error('Error eliminando sede:', error);
      alert('Error al eliminar sede: ' + (error.response?.data?.error || error.message));
    }
  };

  // ============= CATEGORÍAS =============
  const filteredCategories = useMemo(() => {
    return categories
      .filter((c) => {
        const bySearch = c.nombre_categoria?.toLowerCase().includes(searchCategory.toLowerCase());
        const byEstado = selectedEstadoCategory === 'Todos' || c.estado === selectedEstadoCategory;
        return bySearch && byEstado;
      })
      .sort((a, b) => {
        // ✅ Ordenar: Activos primero, luego Inactivos
        if (a.estado === 'Activo' && b.estado !== 'Activo') return -1;
        if (a.estado !== 'Activo' && b.estado === 'Activo') return 1;
        // Si tienen el mismo estado, ordenar alfabéticamente por nombre
        return (a.nombre_categoria || '').localeCompare(b.nombre_categoria || '');
      });
  }, [categories, searchCategory, selectedEstadoCategory]);

  const categoryColumns = [
    { key: 'id_categoria', title: 'ID' },
    { key: 'nombre_categoria', title: 'Categoría' },
    { key: 'descripcion', title: 'Descripción' },
    { 
      key: 'estado', 
      title: 'Estado', 
      render: (v) => {
        const color = v === 'Activo' ? 'success' : 'secondary';
        return <span className={`status-badge status-badge--${color}`}>{v}</span>;
      }
    },
  ];

  const handleCreateCategory = async (payload) => {
    try {
      await createCategory(payload);
      await loadData();
      setShowModal(false);
      alert('Categoría creada exitosamente');
    } catch (error) {
      console.error('Error creando categoría:', error);
      alert('Error al crear categoría: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleUpdateCategory = async (payload) => {
    try {
      await updateCategory(editing.id_categoria, payload);
      await loadData();
      setEditing(null);
      setShowModal(false);
      alert('Categoría actualizada exitosamente');
    } catch (error) {
      console.error('Error actualizando categoría:', error);
      alert('Error al actualizar categoría: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    if (!confirm('¿Está seguro de desactivar esta categoría?')) return;
    try {
      await deleteCategory(categoryId);
      await loadData();
      alert('Categoría desactivada exitosamente');
    } catch (error) {
      console.error('Error eliminando categoría:', error);
      alert('Error al eliminar categoría: ' + (error.response?.data?.error || error.message));
    }
  };

  if (loading) {
    return (
      <div className="settings-page">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando configuración...</p>
        </div>
      </div>
    );
  }

  const openModal = (type) => {
    setEditing(null);
    setShowModal(true);
  };

  const handleEdit = (item) => {
    setEditing(item);
    setShowModal(true);
  };

  return (
    <div className="settings-page">
      <div className="settings-header">
        <h1>⚙️ Configuración del Sistema</h1>
      </div>

      {/* Tabs */}
      <Card padding="none" shadow="small" className="settings-tabs">
        <div className="tabs-header">
          <button
            className={`tab-button ${activeTab === 'usuarios' ? 'tab-button--active' : ''}`}
            onClick={() => setActiveTab('usuarios')}
          >
            👤 Usuarios
          </button>
          <button
            className={`tab-button ${activeTab === 'sedes' ? 'tab-button--active' : ''}`}
            onClick={() => setActiveTab('sedes')}
          >
            🏢 Sedes
          </button>
          <button
            className={`tab-button ${activeTab === 'categorias' ? 'tab-button--active' : ''}`}
            onClick={() => setActiveTab('categorias')}
          >
            📁 Categorías
          </button>
        </div>
      </Card>

      {/* TAB: USUARIOS */}
      {activeTab === 'usuarios' && (
        <>
          <div className="settings-actions">
            <Button variant="primary" icon="➕" onClick={() => openModal('usuario')}>
              Nuevo Usuario
            </Button>
          </div>

          <Card padding="medium" shadow="small" className="settings-controls">
            <div className="controls-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <Input 
                id="search-user" 
                label="Buscar" 
                placeholder="Buscar por nombre, usuario o correo..." 
                value={searchUser} 
                onChange={(e) => setSearchUser(e.target.value)} 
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
                id="estado-user" 
                label="Estado" 
                value={selectedEstadoUser} 
                onChange={(e) => setSelectedEstadoUser(e.target.value)} 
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
              columns={userColumns}
              data={filteredUsers}
              actions={(row) => (
                <>
                  <Button size="small" variant="primary" onClick={() => handleEdit(row)}>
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
        </>
      )}

      {/* TAB: SEDES */}
      {activeTab === 'sedes' && (
        <>
          <div className="settings-actions">
            <Button variant="primary" icon="➕" onClick={() => openModal('sede')}>
              Nueva Sede
            </Button>
          </div>

          <Card padding="medium" shadow="small" className="settings-controls">
            <div className="controls-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
              <Input 
                id="search-location" 
                label="Buscar" 
                placeholder="Buscar por nombre o dirección..." 
                value={searchLocation} 
                onChange={(e) => setSearchLocation(e.target.value)} 
                leftIcon={<span>🔍</span>} 
              />

              <Select 
                id="estado-location" 
                label="Estado" 
                value={selectedEstadoLocation} 
                onChange={(e) => setSelectedEstadoLocation(e.target.value)} 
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
              columns={locationColumns}
              data={filteredLocations}
              actions={(row) => (
                <>
                  <Button size="small" variant="primary" onClick={() => handleEdit(row)}>
                    Editar
                  </Button>
                  {row.estado === 'Activo' && (
                    <Button size="small" variant="danger" onClick={() => handleDeleteLocation(row.id_sede)}>
                      Desactivar
                    </Button>
                  )}
                </>
              )}
            />
          </Card>
        </>
      )}

      {/* TAB: CATEGORÍAS */}
      {activeTab === 'categorias' && (
        <>
          <div className="settings-actions">
            <Button variant="primary" icon="➕" onClick={() => openModal('categoria')}>
              Nueva Categoría
            </Button>
          </div>

          <Card padding="medium" shadow="small" className="settings-controls">
            <div className="controls-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
              <Input 
                id="search-category" 
                label="Buscar" 
                placeholder="Buscar categoría..." 
                value={searchCategory} 
                onChange={(e) => setSearchCategory(e.target.value)} 
                leftIcon={<span>🔍</span>} 
              />

              <Select 
                id="estado-category" 
                label="Estado" 
                value={selectedEstadoCategory} 
                onChange={(e) => setSelectedEstadoCategory(e.target.value)} 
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
              columns={categoryColumns}
              data={filteredCategories}
              actions={(row) => (
                <>
                  <Button size="small" variant="primary" onClick={() => handleEdit(row)}>
                    Editar
                  </Button>
                  {row.estado === 'Activo' && (
                    <Button size="small" variant="danger" onClick={() => handleDeleteCategory(row.id_categoria)}>
                      Desactivar
                    </Button>
                  )}
                </>
              )}
            />
          </Card>
        </>
      )}

      {/* MODALES */}
      <Modal 
        isOpen={showModal} 
        onClose={() => { setShowModal(false); setEditing(null); }} 
        title={
          activeTab === 'usuarios' ? (editing ? 'Editar Usuario' : 'Nuevo Usuario') :
          activeTab === 'sedes' ? (editing ? 'Editar Sede' : 'Nueva Sede') :
          (editing ? 'Editar Categoría' : 'Nueva Categoría')
        }
        size="medium"
      >
        {activeTab === 'usuarios' && (
          <UserForm
            initialValues={editing || undefined}
            onSubmit={editing ? handleUpdateUser : handleCreateUser}
            onCancel={() => { setShowModal(false); setEditing(null); }}
            mode={editing ? 'edit' : 'create'}
            roles={roles}
            locations={locations}
          />
        )}
        
        {activeTab === 'sedes' && (
          <LocationForm
            initialValues={editing || undefined}
            onSubmit={editing ? handleUpdateLocation : handleCreateLocation}
            onCancel={() => { setShowModal(false); setEditing(null); }}
            mode={editing ? 'edit' : 'create'}
          />
        )}
        
        {activeTab === 'categorias' && (
          <CategoryForm
            initialValues={editing || undefined}
            onSubmit={editing ? handleUpdateCategory : handleCreateCategory}
            onCancel={() => { setShowModal(false); setEditing(null); }}
            mode={editing ? 'edit' : 'create'}
          />
        )}
      </Modal>
    </div>
  );
};

export default Settings;
