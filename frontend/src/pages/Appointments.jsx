import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Input, Select, Modal, Table } from '@/components/common';
import AppointmentForm from '@/components/business/AppointmentForm';
import { 
  getAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  getCustomers,
  getLocations
} from '@/api';
import '../styles/Appointments.css';

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [locations, setLocations] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEstado, setSelectedEstado] = useState('Programada');
  const [selectedTipo, setSelectedTipo] = useState('Todos');
  const [selectedLocation, setSelectedLocation] = useState('Todos');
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
      const [appointmentsData, customersData, locationsData] = await Promise.all([
        getAppointments(),
        getCustomers(),
        getLocations()
      ]);
      
      setAppointments(appointmentsData);
      setCustomers(customersData);
      setLocations(locationsData);
    } catch (error) {
      console.error('Error cargando datos:', error);
      alert('Error al cargar datos: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      const bySearch = (
        a.id_cita?.toString().includes(searchTerm) ||
        a.cliente?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.titulo?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      const byEstado = selectedEstado === 'Todos' || a.estado === selectedEstado;
      const byTipo = selectedTipo === 'Todos' || a.tipo_cita === selectedTipo;
      const byLocation = selectedLocation === 'Todos' || a.sede === selectedLocation;
      return bySearch && byEstado && byTipo && byLocation;
    });
  }, [appointments, searchTerm, selectedEstado, selectedTipo, selectedLocation]);

  const columns = [
    { key: 'id_cita', title: 'ID' },
    { key: 'titulo', title: 'Título' },
    { key: 'cliente', title: 'Cliente' },
    { key: 'sede', title: 'Sede' },
    { 
      key: 'fecha_cita', 
      title: 'Fecha',
      sortValue: (v) => new Date(v).getTime(),
      render: (v) => {
        if (!v) return '-';
        const [year, month, day] = v.split('-');
        return `${day}/${month}/${year}`;
      }
    },
    { 
      key: 'hora_cita', 
      title: 'Hora',
      render: (v) => v ? v.substring(0, 5) : '-'
    },
    { 
      key: 'tipo_cita', 
      title: 'Tipo',
      render: (v) => {
        const labels = {
          'Consulta': 'Consulta',
          'Evento': 'Evento',
          'Personalizada': 'Personalizada',
          'Seguimiento': 'Seguimiento'
        };
        return labels[v] || v;
      }
    },
    { 
      key: 'estado', 
      title: 'Estado', 
      render: (v) => {
        const colors = {
          'Programada': 'info',
          'Completada': 'success',
          'Cancelada': 'danger',
          'No_Asistio': 'secondary'
        };
        const labels = {
          'Programada': 'Programada',
          'Completada': 'Completada',
          'Cancelada': 'Cancelada',
          'No_Asistio': 'No Asistió'
        };
        return <span className={`status-badge status-badge--${colors[v]}`}>{labels[v]}</span>;
      }
    },
  ];

  const onCreate = async (payload) => {
    try {
      await createAppointment(payload);
      await loadData();
      setShowModal(false);
      alert('Cita registrada exitosamente');
    } catch (error) {
      console.error('Error creando cita:', error);
      alert('Error al crear cita: ' + (error.response?.data?.error || error.message));
    }
  };

  const onEdit = (appointment) => {
    setEditing(appointment);
    setShowModal(true);
  };

  const onSaveEdit = async (payload) => {
    try {
      await updateAppointment(editing.id_cita, payload);
      await loadData();
      setEditing(null);
      setShowModal(false);
      alert('Cita actualizada exitosamente');
    } catch (error) {
      console.error('Error actualizando cita:', error);
      alert('Error al actualizar cita: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    const motivo = prompt('¿Motivo de cancelación?');
    if (motivo === null) return;

    try {
      await deleteAppointment(appointmentId, { motivo });
      await loadData();
      alert('Cita cancelada exitosamente');
    } catch (error) {
      console.error('Error cancelando cita:', error);
      alert('Error al cancelar cita: ' + (error.response?.data?.error || error.message));
    }
  };

  if (loading) {
    return (
      <div className="appointments-page">
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <p>Cargando citas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="appointments-page">
      <div className="appointments-header">
        <h1>Gestión de Citas</h1>
        <Button variant="primary" icon="📅" onClick={() => { setEditing(null); setShowModal(true); }}>
          Nueva Cita
        </Button>
      </div>

      <Card padding="medium" shadow="small" className="appointments-controls">
        <div 
          className="controls-grid" 
          style={{ 
            gridTemplateColumns: isEmpleado ? 'repeat(3, 1fr)' : 'repeat(4, 1fr)' 
          }}
        >
          <Input 
            id="search" 
            label="Buscar" 
            placeholder="Buscar por ID, cliente o título..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            leftIcon={<span>🔍</span>} 
          />
          
          {/* 🔒 Filtro de sede solo visible para Admin/Gerente */}
          {!isEmpleado && (
            <Select 
              id="location" 
              label="Sede" 
              value={selectedLocation} 
              onChange={(e) => setSelectedLocation(e.target.value)} 
              options={[
                { label: 'Todas las Sedes', value: 'Todos' },
                ...activeLocations.map(l => ({ // ✅ Usa activeLocations
                  label: l.nombre_sede,
                  value: l.nombre_sede
                }))
              ]} 
            />
          )}

          <Select 
            id="tipo" 
            label="Tipo de Cita" 
            value={selectedTipo} 
            onChange={(e) => setSelectedTipo(e.target.value)} 
            options={[
              { label: 'Todos', value: 'Todos' },
              { label: 'Consulta', value: 'Consulta' },
              { label: 'Evento', value: 'Evento' },
              { label: 'Personalizada', value: 'Personalizada' },
              { label: 'Seguimiento', value: 'Seguimiento' }
            ]} 
          />

          <Select 
            id="estado" 
            label="Estado" 
            value={selectedEstado} 
            onChange={(e) => setSelectedEstado(e.target.value)} 
            options={[
              { label: 'Todos', value: 'Todos' },
              { label: 'Programada', value: 'Programada' },
              { label: 'Completada', value: 'Completada' },
              { label: 'Cancelada', value: 'Cancelada' },
              { label: 'No Asistió', value: 'No_Asistio' }
            ]} 
          />
        </div>
      </Card>

      <Card padding="medium" shadow="small">
        <Table
          columns={columns}
          data={filteredAppointments}
          actions={(row) => (
            <>
              {row.estado === 'Programada' && (
                <>
                  <Button size="small" variant="primary" onClick={() => onEdit(row)}>
                    Editar
                  </Button>
                  <Button size="small" variant="danger" onClick={() => handleCancelAppointment(row.id_cita)}>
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
        title={editing ? 'Editar Cita' : 'Nueva Cita'}
        size="large"
      >
        <AppointmentForm
          initialValues={editing || undefined}
          onSubmit={editing ? onSaveEdit : onCreate}
          onCancel={() => { setShowModal(false); setEditing(null); }}
          mode={editing ? 'edit' : 'create'}
          customers={customers}
          locations={activeLocations} // ✅ Pasa activeLocations
          currentUser={usuario}
        />
      </Modal>
    </div>
  );
};

export default Appointments;
