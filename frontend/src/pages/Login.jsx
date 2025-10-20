import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../api';
import { Card, Form, FormGroup, Input, Button } from '@/components/common';
import '../styles/Login.css';

const Login = () => {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async(e) => {
    e.preventDefault();

    try {
      const data = await login(credentials.username, credentials.password);

      // Guardar el token y roleid
      localStorage.setItem('token', data.token);
      localStorage.setItem('roleid', data.roleid);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('isAuthenticated', 'true');

      // Redireccionar según roleid
      if (data.roleid === 1) {
        navigate('/dashboard');  // Admin
      } else if (data.roleid === 2) {
        navigate('/dashboard');  // Owner (también al dashboard)
      } else if (data.roleid === 3) {
        navigate('/employee');   // Employee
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
              id="username"
              name="username"
              label="Usuario"
              placeholder="Ingresa tu usuario"
              value={credentials.username}
              onChange={handleChange}
              required
            />
          </FormGroup>

          <FormGroup>
            <Input
              id="password"
              name="password"
              type="password"
              label="Contraseña"
              placeholder="Ingresa tu contraseña"
              value={credentials.password}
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

        <div className="login-footer">
          <p className="demo-credentials">
            <strong>Credenciales de prueba:</strong>
            <br />
            Usuario: admin | Contraseña: 123
          </p>
        </div>
      </Card>
    </div>
  );
};

export default Login;
