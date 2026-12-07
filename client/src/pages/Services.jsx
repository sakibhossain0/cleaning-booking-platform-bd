import { useEffect, useState } from 'react';
import { api } from '../api.js';

const CATEGORIES = [
  { value: '', label: 'All' },
  { value: 'home', label: 'Home' },
  { value: 'office', label: 'Office' },
  { value: 'specialised', label: 'Specialised' },
];

const PRICING_TYPES = { hourly: 'Hourly', fixed: 'Fixed price', per_unit: 'Per item' };

// 3500 -> "৳3,500"  (en-IN puts the commas the Bangladeshi way: ৳1,00,000)
function formatTaka(amount) {
  return '৳' + amount.toLocaleString('en-IN');
}

export default function Services() {
  const [services, setServices] = useState([]);
  const [category, setCategory] = useState(''); // '' means all categories
  const [error, setError] = useState('');

  // Load the services when the page opens, and again every time the category changes
  useEffect(() => {
    api('/services?category=' + category)
      .then((data) => setServices(data))
      .catch((err) => setError(err.message));
  }, [category]);

  return (
    <>
      <h1>Our services</h1>
      <p className="muted">Prices are in Taka and include 15% VAT.</p>

      <div className="chips">
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            className={category === c.value ? 'chip chip-active' : 'chip'}
            onClick={() => setCategory(c.value)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      <div className="grid">
        {services.map((s) => (
          <div key={s._id} className="card service-card">
            {/* The picture link is saved in images.thumbnail. Without one we show a plain box. */}
            {s.images?.thumbnail ? (
              <img className="service-img" src={s.images.thumbnail} alt={s.name.en} />
            ) : (
              <div className="service-img service-img-empty">No picture yet</div>
            )}
            <span className="tag">{s.category}</span>
            <h3>{s.name.en}</h3>
            {s.name.bn && <p className="bangla muted">{s.name.bn}</p>}
            <p>{s.shortDescription?.en}</p>
            <div className="service-price">
              <span>
                From <b>{formatTaka(s.pricing.fromPrice)}</b> {s.pricing.fromPriceUnit?.en}
              </span>
              <span className="muted small">{PRICING_TYPES[s.pricing.model]}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
