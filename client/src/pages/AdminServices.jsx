import { useEffect, useState } from 'react';
import { api } from '../api.js';

const emptyForm = { nameEn: '', nameBn: '', category: 'home', description: '', price: '', image: '' };

export default function AdminServices() {
  const [services, setServices] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Load every service, hidden ones too
  function loadServices() {
    api('/services/all')
      .then((data) => setServices(data))
      .catch((err) => setError(err.message));
  }

  // Run once, when the page opens
  useEffect(() => {
    loadServices();
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function addService(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api('/services', 'POST', form);
      setSuccess('Service added');
      setForm(emptyForm);
      loadServices(); // show the new service in the table
    } catch (err) {
      setError(err.message);
    }
  }

  // changes is { price: 400 }, { image: '...' } or { isActive: false }
  async function updateService(id, changes) {
    setError('');
    setSuccess('');
    try {
      await api('/services/' + id, 'PUT', changes);
      setSuccess('Saved');
      loadServices();
    } catch (err) {
      setError(err.message);
    }
  }

  // Each row has a small form with one price input. We read its value when Save is clicked.
  function savePrice(e, id) {
    e.preventDefault();
    updateService(id, { price: e.target.price.value });
  }

  // The picture form works the same way as the price form
  function savePicture(e, id) {
    e.preventDefault();
    updateService(id, { image: e.target.image.value });
  }

  return (
    <>
      <h1>Manage services</h1>
      <p className="muted">Add a service, change its price or picture, or hide it from the website.</p>

      {success && <p className="alert alert-success">{success}</p>}
      {error && <p className="alert alert-error">{error}</p>}

      <form className="card" onSubmit={addService}>
        <h2>Add a service (price per hour)</h2>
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
            Category
            <select name="category" value={form.category} onChange={handleChange}>
              <option value="home">Home</option>
              <option value="office">Office</option>
              <option value="specialised">Specialised</option>
            </select>
          </label>
          <label>
            Price per hour (৳)
            <input type="number" name="price" min="1" value={form.price} onChange={handleChange} required />
          </label>
        </div>
        <label>
          Short description
          <input name="description" value={form.description} onChange={handleChange} />
        </label>
        <label>
          Picture link <span className="muted">(optional, the web address of an image)</span>
          <input name="image" value={form.image} onChange={handleChange} placeholder="https://..." />
        </label>
        {/* A preview, so the admin can see the picture before saving */}
        {form.image && <img className="image-preview" src={form.image} alt="Preview" />}
        <button className="btn">Add service</button>
      </form>

      <div className="card table-card">
        <table className="admin-table services-table">
          <thead>
            <tr>
              <th>Service</th>
              <th>Category</th>
              <th>From price (৳)</th>
              <th>Picture link</th>
              <th>Status</th>
              <th>Show on website</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s._id} className={s.isActive ? '' : 'row-hidden'}>
                <td>
                  <div className="service-cell">
                    {s.images?.thumbnail ? <img className="thumb" src={s.images.thumbnail} alt="" /> : <div className="thumb" />}
                    <div>
                      <b>{s.name.en}</b>
                      {s.name.bn && <div className="bangla muted">{s.name.bn}</div>}
                    </div>
                  </div>
                </td>
                <td className="capitalize">{s.category}</td>
                <td>
                  {/* defaultValue puts the current price in the box; the admin can type a new one */}
                  <form className="price-form" onSubmit={(e) => savePrice(e, s._id)}>
                    <input type="number" name="price" min="1" defaultValue={s.pricing.fromPrice} required />
                    <button className="btn btn-small">Save</button>
                  </form>
                </td>
                <td>
                  <form className="price-form" onSubmit={(e) => savePicture(e, s._id)}>
                    <input name="image" className="image-input" defaultValue={s.images?.thumbnail} placeholder="https://..." />
                    <button className="btn btn-small">Save</button>
                  </form>
                </td>
                <td>
                  {s.isActive ? <span className="badge badge-green">Visible</span> : <span className="badge">Hidden</span>}
                </td>
                <td>
                  <button className="btn btn-light btn-small" onClick={() => updateService(s._id, { isActive: !s.isActive })}>
                    {s.isActive ? 'Hide' : 'Show'}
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
