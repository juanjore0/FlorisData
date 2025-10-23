import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '@/api';
import { Card, Form, FormGroup, Input, Button } from '@/components/common';
import '../styles/Login.css';

const Login = () => {
  const [credentials, setCredentials] = useState({ nombre_usuario: '', contrasena: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = await login(credentials.nombre_usuario, credentials.contrasena);
      const usuario = data.usuario;

      // Redirigir según el rol del usuario
      if (usuario.id_rol === 1) {
        navigate('/dashboard');  // Administrador
      } else if (usuario.id_rol === 2) {
        navigate('/dashboard');  // Propietario
      } else if (usuario.id_rol === 3) {
        navigate('/employee');   // Empleado
      } else {
        setError('Rol de usuario desconocido.');
      }
    } catch (err) {
      setError('Credenciales inválidas. Por favor, intenta de nuevo.');
    }
  };

  const handleChange = (e) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  return (
    <div className="login-container">
      <div className="login-background"></div>

      <Card className="login-card" padding="large" shadow="large">
        <div className="login-header">
          <div className="logo">🌸</div>
          <h1>FlorisData</h1>
          <p>Sistema de Gestión de Floristería</p>
        </div>

        <Form onSubmit={handleSubmit} className="login-form">
          <FormGroup>
            <Input
              id="nombre_usuario"
              name="nombre_usuario"
              label="Usuario"
              placeholder="Ingresa tu usuario"
              value={credentials.nombre_usuario}
              onChange={handleChange}
              required
            />
          </FormGroup>

          <FormGroup>
            <Input
              id="contrasena"
              name="contrasena"
              type="password"
              label="Contraseña"
              placeholder="Ingresa tu contraseña"
              value={credentials.contrasena}
              onChange={handleChange}
              required
            />
          </FormGroup>

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          <Button type="submit" variant="primary" fullWidth>
            Iniciar Sesión
          </Button>
        </Form>
      </Card>
    </div>
  );
};

export default Login;
