import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function Login({ onLogin }) {
  const [form, setForm] = useState({ phone: '', password: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await api('/auth/login', 'POST', form);
      onLogin(data); // save the token and the user (see App.jsx)
      // Admins go to the messages page, customers to their account
      navigate(data.user.role === 'admin' ? '/admin/messages' : '/account');
    } catch (err) {
      setError(err.message); // e.g. "Wrong mobile number or password"
    }
  }

  return (
    <div className="card auth-card">
      <h1>Log in</h1>
      <p className="muted">Use the mobile number you registered with.</p>

      {error && <p className="alert alert-error">{error}</p>}

      <form onSubmit={handleSubmit}>
        <label>
          Mobile number
          <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="01712345678" required />
        </label>
        <label>
          Password
          <input type="password" name="password" value={form.password} onChange={handleChange} required />
        </label>
        <button className="btn btn-full">Log in</button>
      </form>

      <p className="auth-switch">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </div>
  );
}
