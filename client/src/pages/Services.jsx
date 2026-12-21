import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { formatTaka, translate } from '../format.js';

export default function Services({ t, lang }) {
  const [services, setServices] = useState([]);
  const [category, setCategory] = useState(''); // '' means all categories
  const [error, setError] = useState('');

  // Load the services when the page opens, and again every time the category changes
  useEffect(() => {
    api('/services?category=' + category)
      .then((data) => setServices(data))
      .catch((err) => setError(err.message));
  }, [category]);

  // The filter buttons: All, Home, Office, Specialised
  const categories = [
    { value: '', label: t.all },
    { value: 'home', label: t.categories.home },
    { value: 'office', label: t.categories.office },
    { value: 'specialised', label: t.categories.specialised },
  ];

  return (
    <>
      <h1>{t.servicesTitle}</h1>
      <p className="muted">{t.pricesNote}</p>

      <div className="chips">
        {categories.map((c) => (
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
              <img className="service-img" src={s.images.thumbnail} alt={translate(s.name, lang)} />
            ) : (
              <div className="service-img service-img-empty">{t.noPicture}</div>
            )}
            <span className="tag">{t.categories[s.category]}</span>
            <h3>{translate(s.name, lang)}</h3>
            <p>{translate(s.shortDescription, lang)}</p>
            <div className="service-price">
              <span>
                {t.from} <b>{formatTaka(s.pricing.fromPrice, lang)}</b> {translate(s.pricing.fromPriceUnit, lang)}
              </span>
              <span className="muted small">{t.pricingModels[s.pricing.model]}</span>
            </div>
            {/* Opens the booking page with this service already chosen */}
            <Link to={'/book?service=' + s._id} className="btn btn-full service-book">{t.bookNow}</Link>
          </div>
        ))}
      </div>
    </>
  );
}
