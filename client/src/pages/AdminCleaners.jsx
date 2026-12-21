import { useEffect, useState } from 'react';
import { api } from '../api.js';

const emptyForm = { name: '', phone: '', gender: 'female', nidLast4: '', verified: false };

export default function AdminCleaners() {
  const [cleaners, setCleaners] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  function loadCleaners() {
    api('/cleaners')
      .then((data) => setCleaners(data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadCleaners();
  }, []);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  }

  async function addCleaner(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api('/cleaners', 'POST', form);
      setSuccess('Cleaner added');
      setForm(emptyForm);
      loadCleaners();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeStatus(id, status) {
    setError('');
    try {
      await api('/cleaners/' + id, 'PUT', { status });
      loadCleaners();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>Cleaners</h1>
      <p className="muted">Only active cleaners count as free when customers book.</p>

      {success && <p className="alert alert-success">{success}</p>}
      {error && <p className="alert alert-error">{error}</p>}

      <form className="card" onSubmit={addCleaner}>
        <h2>Add a cleaner</h2>
        <div className="form-grid">
          <label>
            Name
            <input name="name" value={form.name} onChange={handleChange} required />
          </label>
          <label>
            Mobile number
            <input type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="01712345678" required />
          </label>
          <label>
            Gender
            <select name="gender" value={form.gender} onChange={handleChange}>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </label>
          <label>
            Last 4 digits of NID
            <input name="nidLast4" value={form.nidLast4} onChange={handleChange} maxLength={4} />
          </label>
        </div>
        <label className="checkbox">
          <input type="checkbox" name="verified" checked={form.verified} onChange={handleChange} />
          NID and police clearance checked
        </label>
        <button className="btn">Add cleaner</button>
      </form>

      <div className="card table-card">
        <table className="admin-table">
          <thead>
            <tr><th>Name</th><th>Mobile</th><th>Gender</th><th>Checked</th><th>Status</th></tr>
          </thead>
          <tbody>
            {cleaners.map((c) => (
              <tr key={c._id}>
                <td>{c.name}</td>
                <td>{c.phone}</td>
                <td className="capitalize">{c.gender}</td>
                <td>{c.verification?.nidVerifiedAt ? 'Yes' : 'No'}</td>
                <td>
                  <select value={c.status} onChange={(e) => changeStatus(c._id, e.target.value)}>
                    <option value="active">Active</option>
                    <option value="on_leave">On leave</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
