import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatTaka } from '../format.js';

const emptyForm = { code: '', name: '', percentOff: '', amountOff: '', minOrder: '', endsAt: '', showOnWebsite: false };

export default function AdminPromotions() {
  const [promotions, setPromotions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  function loadPromotions() {
    api('/promotions')
      .then((data) => setPromotions(data))
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    loadPromotions();
  }, []);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  }

  async function addPromotion(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api('/promotions', 'POST', form);
      setSuccess('Promo code added');
      setForm(emptyForm);
      loadPromotions();
    } catch (err) {
      setError(err.message); // e.g. "Set either percentOff or amountOff"
    }
  }

  async function switchOnOff(p) {
    setError('');
    try {
      await api('/promotions/' + p._id, 'PUT', { isActive: !p.isActive });
      loadPromotions();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>Promo codes</h1>
      <p className="muted">Customers type the code on the booking page to get the discount.</p>

      {success && <p className="alert alert-success">{success}</p>}
      {error && <p className="alert alert-error">{error}</p>}

      <form className="card" onSubmit={addPromotion}>
        <h2>Add a promo code</h2>
        <div className="form-grid">
          <label>
            Code
            <input name="code" value={form.code} onChange={handleChange} placeholder="EID20" required />
          </label>
          <label>
            Name <span className="muted">(shown on the home page)</span>
            <input name="name" value={form.name} onChange={handleChange} placeholder="Eid offer: 20% off" />
          </label>
          <label>
            Percent off <span className="muted">(or Taka off)</span>
            <input type="number" name="percentOff" min="1" max="100" value={form.percentOff} onChange={handleChange} />
          </label>
          <label>
            Taka off <span className="muted">(or percent off)</span>
            <input type="number" name="amountOff" min="1" value={form.amountOff} onChange={handleChange} />
          </label>
          <label>
            Minimum order (৳)
            <input type="number" name="minOrder" min="0" value={form.minOrder} onChange={handleChange} />
          </label>
          <label>
            Last day <span className="muted">(optional)</span>
            <input type="date" name="endsAt" value={form.endsAt} onChange={handleChange} />
          </label>
        </div>
        <label className="checkbox">
          <input type="checkbox" name="showOnWebsite" checked={form.showOnWebsite} onChange={handleChange} />
          Show this offer on the home page
        </label>
        <button className="btn">Add promo code</button>
      </form>

      <div className="card table-card">
        <table className="admin-table">
          <thead>
            <tr><th>Code</th><th>Name</th><th>Discount</th><th>Min. order</th><th>Used</th><th>Last day</th><th>Status</th></tr>
          </thead>
          <tbody>
            {promotions.map((p) => (
              <tr key={p._id} className={p.isActive ? '' : 'row-hidden'}>
                <td><b>{p.code}</b></td>
                <td>{p.name.en}</td>
                <td>{p.percentOff ? p.percentOff + '%' : formatTaka(p.amountOff)}</td>
                <td>{formatTaka(p.minOrder)}</td>
                <td>{p.usedCount}</td>
                <td>{p.endsAt ? new Date(p.endsAt).toLocaleDateString('en-GB') : '-'}</td>
                <td>
                  <button className="btn btn-light btn-small" onClick={() => switchOnOff(p)}>
                    {p.isActive ? 'Switch off' : 'Switch on'}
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
