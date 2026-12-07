import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Account() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  // When the page opens, ask the server who is logged in.
  // This is a protected route: it only works if we send a valid token.
  useEffect(() => {
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="alert alert-error">{error}</p>;
  if (!user) return <p className="muted">Loading...</p>;

  return (
    <div className="card">
      <h1>My account</h1>

      <table className="details">
        <tbody>
          <tr><th>Name</th><td>{user.name}</td></tr>
          <tr><th>Mobile number</th><td>{user.phone}</td></tr>
          <tr><th>Email</th><td>{user.email || 'Not given'}</td></tr>
          <tr><th>Role</th><td>{user.role}</td></tr>
          <tr><th>Member since</th><td>{new Date(user.createdAt).toLocaleDateString('en-GB')}</td></tr>
        </tbody>
      </table>

      <div className="actions">
        {user.role === 'admin' ? (
          <>
            <Link to="/admin/services" className="btn">Manage services</Link>
            <Link to="/admin/messages" className="btn btn-light">Read messages</Link>
          </>
        ) : (
          <>
            <Link to="/services" className="btn">Browse services</Link>
            <Link to="/contact" className="btn btn-light">Contact us</Link>
          </>
        )}
      </div>
    </div>
  );
}
