import { useEffect, useState } from 'react';

const API = 'http://localhost:5000/api';

export default function Citas() {
  const [citas, setCitas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [sedes, setSedes] = useState([]);
  const [form, setForm] = useState({
    id_cliente: '',
    id_sede: '',
    id_usuario: 1,
    fecha_cita: '',
    hora_cita: '',
    tipo_cita: 'Personalizada',
    estado: 'Programada',
    titulo: '',
    descripcion: ''
  });
  const [filtros, setFiltros] = useState({ fecha: '', id_sede: '', estado: '' });
  const [loading, setLoading] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    const [cRes, clRes, sRes] = await Promise.all([
      fetch(`${API}/appointments`).then(r => r.json()),
      fetch(`${API}/customers`).then(r => r.json()),
      fetch(`${API}/locations`).then(r => r.json())
    ]);
    setCitas(cRes);
    setClientes(clRes);
    setSedes(sRes);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const applyFilters = async () => {
    const params = new URLSearchParams();
    if (filtros.fecha) params.set('fecha', filtros.fecha);
    if (filtros.id_sede) params.set('id_sede', filtros.id_sede);
    if (filtros.estado) params.set('estado', filtros.estado);
    const res = await fetch(`${API}/appointments?${params.toString()}`);
    setCitas(await res.json());
  };

  const create = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API}/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    const data = await res.json();
    if (data.success) {
      await fetchAll();
      setForm({
        id_cliente: '', id_sede: '', id_usuario: 1, fecha_cita: '', hora_cita: '',
        tipo_cita: 'Personalizada', estado: 'Programada', titulo: '', descripcion: ''
      });
      alert('Cita creada');
    } else {
      alert(data.error || 'Error');
    }
  };

  const changeStatus = async (id_cita, estado, comentarios='') => {
    const res = await fetch(`${API}/appointments/${id_cita}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado, comentarios, id_usuario: 1 })
    });
    const data = await res.json();
    if (data.success) {
      await fetchAll();
    } else {
      alert(data.error || 'Error');
    }
  };

  return (
    <div style={{ padding: 16 }}>
      <h2>Citas</h2>

      <section style={{ marginBottom: 24 }}>
        <h3>Nueva cita</h3>
        <form onSubmit={create} style={{ display: 'grid', gap: 8, maxWidth: 600 }}>
          <select value={form.id_cliente} onChange={e => setForm({ ...form, id_cliente: e.target.value })} required>
            <option value="">Seleccione cliente</option>
            {clientes.map(c => <option key={c.id_cliente} value={c.id_cliente}>{c.nombre_completo}</option>)}
          </select>

          <select value={form.id_sede} onChange={e => setForm({ ...form, id_sede: e.target.value })} required>
            <option value="">Seleccione sede</option>
            {sedes.map(s => <option key={s.id_sede} value={s.id_sede}>{s.nombre_sede}</option>)}
          </select>

          <input type="date" value={form.fecha_cita} onChange={e => setForm({ ...form, fecha_cita: e.target.value })} required />
          <input type="time" value={form.hora_cita} onChange={e => setForm({ ...form, hora_cita: e.target.value })} required />

          <select value={form.tipo_cita} onChange={e => setForm({ ...form, tipo_cita: e.target.value })}>
            <option>Personalizada</option>
            <option>Consulta</option>
            <option>Evento</option>
            <option>Seguimiento</option>
          </select>

          <input placeholder="Título" value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} required />
          <textarea placeholder="Descripción" value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} />

          <button type="submit">Crear cita</button>
        </form>
      </section>

      <section style={{ marginBottom: 16 }}>
        <h3>Filtros</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input type="date" value={filtros.fecha} onChange={e => setFiltros({ ...filtros, fecha: e.target.value })} />
          <select value={filtros.id_sede} onChange={e => setFiltros({ ...filtros, id_sede: e.target.value })}>
            <option value="">Todas las sedes</option>
            {sedes.map(s => <option key={s.id_sede} value={s.id_sede}>{s.nombre_sede}</option>)}
          </select>
          <select value={filtros.estado} onChange={e => setFiltros({ ...filtros, estado: e.target.value })}>
            <option value="">Todos los estados</option>
            {['Programada','Confirmada','En_Proceso','Completada','Cancelada','No_Asistio'].map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          <button onClick={applyFilters}>Aplicar</button>
          <button onClick={() => { setFiltros({ fecha:'', id_sede:'', estado:'' }); fetchAll(); }}>Limpiar</button>
        </div>
      </section>

      <section>
        <h3>Listado</h3>
        {loading ? <p>Cargando...</p> : (
          <table border="1" cellPadding="6" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Hora</th>
                <th>Sede</th>
                <th>Cliente</th>
                <th>Título</th>
                <th>Tipo</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {citas.map(c => (
                <tr key={c.id_cita}>
                  <td>{c.fecha_cita?.slice(0,10)}</td>
                  <td>{c.hora_cita?.slice(0,5)}</td>
                  <td>{c.sede}</td>
                  <td>{c.cliente}</td>
                  <td>{c.titulo}</td>
                  <td>{c.tipo_cita}</td>
                  <td>{c.estado}</td>
                  <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button onClick={() => changeStatus(c.id_cita, 'Confirmada')}>Confirmar</button>
                    <button onClick={() => changeStatus(c.id_cita, 'En_Proceso')}>Iniciar</button>
                    <button onClick={() => changeStatus(c.id_cita, 'Completada')}>Completar</button>
                    <button onClick={() => {
                      const motivo = prompt('Motivo de cancelación:') || '';
                      changeStatus(c.id_cita, 'Cancelada', motivo);
                    }}>Cancelar</button>
                    <button onClick={async () => {
                      if (!confirm('¿Eliminar cita?')) return;
                      const res = await fetch(`${API}/appointments/${c.id_cita}`, { method: 'DELETE' });
                      const data = await res.json();
                      if (data.success) fetchAll(); else alert(data.error || 'Error');
                    }}>Eliminar</button>
                  </td>
                </tr>
              ))}
              {citas.length === 0 && (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center' }}>Sin resultados</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
