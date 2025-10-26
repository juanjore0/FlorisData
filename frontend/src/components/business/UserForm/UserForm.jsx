import { useState, useEffect } from 'react';
import { Form, FormGroup, FormRow, Input, Select, Button, Card } from '@/components/common';

const UserForm = ({ initialValues, onSubmit, onCancel, mode, roles, locations }) => {
  const [formData, setFormData] = useState({
    nombre_usuario: '',
    contrasena: '',
    nombre_completo: '',
    correo: '',
    id_rol: '',
    id_sede: '',
    estado: 'Activo'
  });

  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (initialValues) {
      setFormData({
        nombre_usuario: initialValues.nombre_usuario || '',
        contrasena: '', // No cargar contraseña en modo edición
        nombre_completo: initialValues.nombre_completo || '',
        correo: initialValues.correo || '',
        id_rol: initialValues.id_rol || '',
        id_sede: initialValues.id_sede || '',
        estado: initialValues.estado || 'Activo'
      });
    }
  }, [initialValues]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validaciones
    if (!formData.nombre_usuario || !formData.nombre_completo || !formData.correo || !formData.id_rol) {
      alert('Por favor complete todos los campos obligatorios');
      return;
    }

    // En modo creación, la contraseña es obligatoria
    if (mode === 'create' && !formData.contrasena) {
      alert('La contraseña es obligatoria');
      return;
    }

    // Si no se proporciona contraseña en modo edición, no la incluimos
    const payload = { ...formData };
    if (mode === 'edit' && !formData.contrasena) {
      delete payload.contrasena;
    }

    onSubmit(payload);
  };

  return (
    <Card padding="medium">
      <Form onSubmit={handleSubmit}>
        <FormRow columns={2}>
          <FormGroup label="Nombre de Usuario" required>
            <Input
              id="nombre_usuario"
              name="nombre_usuario"
              value={formData.nombre_usuario}
              onChange={handleChange}
              placeholder="Ingrese nombre de usuario"
              required
            />
          </FormGroup>

          <FormGroup label={mode === 'create' ? 'Contraseña' : 'Nueva Contraseña'} required={mode === 'create'}>
            <div style={{ position: 'relative' }}>
              <Input
                id="contrasena"
                name="contrasena"
                type={showPassword ? 'text' : 'password'}
                value={formData.contrasena}
                onChange={handleChange}
                placeholder={mode === 'create' ? 'Ingrese contraseña' : 'Dejar vacío para no cambiar'}
                required={mode === 'create'}
                style={{ paddingRight: '40px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '8px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '18px',
                  padding: '4px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? '👁️' : '🔒'}
              </button>
            </div>
          </FormGroup>
        </FormRow>

        <FormRow columns={2}>
          <FormGroup label="Nombre Completo" required>
            <Input
              id="nombre_completo"
              name="nombre_completo"
              value={formData.nombre_completo}
              onChange={handleChange}
              placeholder="Ingrese nombre completo"
              required
            />
          </FormGroup>

          <FormGroup label="Correo Electrónico" required>
            <Input
              id="correo"
              name="correo"
              type="email"
              value={formData.correo}
              onChange={handleChange}
              placeholder="Ingrese correo electrónico"
              required
            />
          </FormGroup>
        </FormRow>

        <FormRow columns={3}>
          <FormGroup label="Rol" required>
            <Select
              id="id_rol"
              name="id_rol"
              value={formData.id_rol}
              onChange={handleChange}
              required
              options={[
                { label: 'Seleccione un rol', value: '' },
                ...(roles || []).map(r => ({
                  label: r.nombre_rol,
                  value: r.id_rol
                }))
              ]}
            />
            <small style={{ color: '#6b7280', fontSize: '0.875rem', marginTop: '0.25rem', display: 'block' }}>
              Define los permisos del usuario
            </small>
          </FormGroup>

          <FormGroup label="Sede Asignada">
            <Select
              id="id_sede"
              name="id_sede"
              value={formData.id_sede || ''}
              onChange={handleChange}
              options={[
                { label: 'Sin sede asignada', value: '' },
                ...(locations || []).map(l => ({
                  label: l.nombre_sede,
                  value: l.id_sede
                }))
              ]}
            />
            <small style={{ color: '#6b7280', fontSize: '0.875rem', marginTop: '0.25rem', display: 'block' }}>
              Sede donde trabaja el usuario
            </small>
          </FormGroup>

          <FormGroup label="Estado" required>
            <Select
              id="estado"
              name="estado"
              value={formData.estado}
              onChange={handleChange}
              required
              options={[
                { label: 'Activo', value: 'Activo' },
                { label: 'Inactivo', value: 'Inactivo' }
              ]}
            />
            <small style={{ color: '#6b7280', fontSize: '0.875rem', marginTop: '0.25rem', display: 'block' }}>
              Usuario {formData.estado === 'Activo' ? 'puede' : 'no puede'} iniciar sesión
            </small>
          </FormGroup>
        </FormRow>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary">
            {mode === 'create' ? 'Crear Usuario' : 'Actualizar Usuario'}
          </Button>
        </div>
      </Form>
    </Card>
  );
};

export default UserForm;
