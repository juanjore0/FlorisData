// API helper for appointments
export async function fetchAppointments(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`http://localhost:5000/api/appointments${qs ? `?${qs}` : ''}`);
  return res.json();
}

export async function createAppointment(payload) {
  const res = await fetch('http://localhost:5000/api/appointments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function changeAppointmentStatus(id, estado, comentarios = '', id_usuario = 1) {
  const res = await fetch(`http://localhost:5000/api/appointments/${id}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado, comentarios, id_usuario })
  });
  return res.json();
}

export async function deleteAppointment(id) {
  const res = await fetch(`http://localhost:5000/api/appointments/${id}`, { method: 'DELETE' });
  return res.json();
}
