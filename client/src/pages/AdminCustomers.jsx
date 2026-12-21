import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatTaka } from '../format.js';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  function loadCustomers() {
    api('/users')
      .then((data) => setCustomers(data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  async function changeStatus(id, status) {
    setError('');
    try {
      await api('/users/' + id, 'PUT', { status });
      loadCustomers();
    } catch (err) {
      setError(err.message);
    }
  }

  // Search by name or mobile number, in the browser (the list is already loaded)
  const shown = customers.filter(
    (c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search),
  );

  return (
    <>
      <h1>Customers</h1>
      <p className="muted">A blocked customer cannot log in or book.</p>

      <input className="search" placeholder="Search by name or mobile number" value={search} onChange={(e) => setSearch(e.target.value)} />
      {error && <p className="alert alert-error">{error}</p>}

      <div className="card table-card">
        <table className="admin-table">
          <thead>
            <tr><th>Name</th><th>Mobile</th><th>Email</th><th>Bookings</th><th>Spent</th><th>Joined</th><th>Status</th></tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c._id}>
                <td>{c.name}</td>
                <td>{c.phone}</td>
                <td>{c.email || '-'}</td>
                <td>{c.stats.bookings}</td>
                <td>{formatTaka(c.stats.totalSpent)}</td>
                <td>{new Date(c.createdAt).toLocaleDateString('en-GB')}</td>
                <td>
                  {c.status === 'active' ? (
                    <button className="btn btn-danger btn-small" onClick={() => changeStatus(c._id, 'blocked')}>Block</button>
                  ) : (
                    <button className="btn btn-light btn-small" onClick={() => changeStatus(c._id, 'active')}>Unblock</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
