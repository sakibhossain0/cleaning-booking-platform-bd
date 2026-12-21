import { useEffect, useState } from 'react';
import { api } from '../api.js';

const emptyForm = { nameEn: '', nameBn: '', travelFee: '' };

export default function AdminAreas() {
  const [areas, setAreas] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Load every area, hidden ones too
  function loadAreas() {
    api('/areas/all')
      .then((data) => setAreas(data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadAreas();
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function addArea(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api('/areas', 'POST', form);
      setSuccess('Area added');
      setForm(emptyForm);
      loadAreas();
    } catch (err) {
      setError(err.message); // e.g. "This already exists"
    }
  }

  // changes is { travelFee: 100 } or { isActive: false }
  async function updateArea(id, changes) {
    setError('');
    setSuccess('');
    try {
      await api('/areas/' + id, 'PUT', changes);
      setSuccess('Saved');
      loadAreas();
    } catch (err) {
      setError(err.message);
    }
  }

  function saveFee(e, id) {
    e.preventDefault();
    updateArea(id, { travelFee: e.target.travelFee.value });
  }

  return (
    <>
      <h1>Areas</h1>
      <p className="muted">The Dhaka areas customers can book in, and the travel fee added to each booking there.</p>

      {success && <p className="alert alert-success">{success}</p>}
      {error && <p className="alert alert-error">{error}</p>}

      <form className="card" onSubmit={addArea}>
        <h2>Add an area</h2>
        <div className="form-grid">
          <label>
            Name in English
            <input name="nameEn" value={form.nameEn} onChange={handleChange} required />
          </label>
          <label>
            Name in Bangla <span className="muted">(optional)</span>
            <input name="nameBn" className="bangla" value={form.nameBn} onChange={handleChange} />
          </label>
          <label>
            Travel fee (৳)
            <input type="number" name="travelFee" min="0" value={form.travelFee} onChange={handleChange} />
          </label>
        </div>
        <button className="btn">Add area</button>
      </form>

      <div className="card table-card">
        <table className="admin-table">
          <thead>
            <tr><th>Area</th><th>Travel fee (৳)</th><th>Status</th><th>Show on website</th></tr>
          </thead>
          <tbody>
            {areas.map((a) => (
              <tr key={a._id} className={a.isActive ? '' : 'row-hidden'}>
                <td>
                  <b>{a.name.en}</b>
                  {a.name.bn && <div className="bangla muted">{a.name.bn}</div>}
                </td>
                <td>
                  <form className="price-form" onSubmit={(e) => saveFee(e, a._id)}>
                    <input type="number" name="travelFee" min="0" defaultValue={a.travelFee} required />
                    <button className="btn btn-small">Save</button>
                  </form>
                </td>
                <td>{a.isActive ? <span className="badge badge-green">Visible</span> : <span className="badge">Hidden</span>}</td>
                <td>
                  <button className="btn btn-light btn-small" onClick={() => updateArea(a._id, { isActive: !a.isActive })}>
                    {a.isActive ? 'Hide' : 'Show'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
