import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Account({ t }) {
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
  if (!user) return <p className="muted">{t.loading}</p>;

  return (
    <div className="card">
      <h1>{t.accountTitle}</h1>

      <table className="details">
        <tbody>
          <tr><th>{t.name}</th><td>{user.name}</td></tr>
          <tr><th>{t.mobile}</th><td>{user.phone}</td></tr>
          <tr><th>{t.email}</th><td>{user.email || t.notGiven}</td></tr>
          <tr><th>{t.bookingsCount}</th><td>{user.stats.bookings}</td></tr>
          <tr><th>{t.memberSince}</th><td>{new Date(user.createdAt).toLocaleDateString('en-GB')}</td></tr>
        </tbody>
      </table>

      <div className="actions">
        {user.role === 'admin' ? (
          <Link to="/admin" className="btn">{t.admin}</Link>
        ) : (
          <>
            <Link to="/my-bookings" className="btn">{t.myBookings}</Link>
            <Link to="/book" className="btn btn-light">{t.bookNow}</Link>
          </>
        )}
      </div>
    </div>
  );
}
