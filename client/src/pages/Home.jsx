import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { translate } from '../format.js';

export default function Home({ t, lang }) {
  const [services, setServices] = useState([]);
  const [areas, setAreas] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [offers, setOffers] = useState([]);
  const navigate = useNavigate();

  // Load what the home page shows. The 4 requests go out at the same time.
  // If the server cannot be reached, the page still shows its own text.
  useEffect(() => {
    api('/services').then((data) => setServices(data)).catch(() => {});
    api('/areas').then((data) => setAreas(data)).catch(() => {});
    api('/reviews').then((data) => setReviews(data)).catch(() => {});
    api('/promotions/active').then((data) => setOffers(data)).catch(() => {});
  }, []);

  // The quick booking box opens the booking page with the service and the area filled in.
  // e.target is the form; e.target.service is its select called "service".
  function startBooking(e) {
    e.preventDefault();
    navigate(`/book?service=${e.target.service.value}&area=${e.target.area.value}`);
  }

  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">{t.heroEyebrow}</p>
          <h1>{t.heroTitle}</h1>
          <p className="lead">{t.heroLead}</p>
          <ul className="checklist">
            {t.why.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <Link to="/services" className="btn btn-light btn-big">{t.seeServices}</Link>
        </div>

        <form className="card" onSubmit={startBooking}>
          <h2>{t.quickTitle}</h2>
          <label>
            {t.chooseService}
            <select name="service" required>
              <option value="">{t.select}</option>
              {services.map((s) => (
                <option key={s._id} value={s._id}>{translate(s.name, lang)}</option>
              ))}
            </select>
          </label>
          <label>
            {t.chooseArea}
            <select name="area" required>
              <option value="">{t.select}</option>
              {areas.map((a) => (
                <option key={a._id} value={a._id}>{translate(a.name, lang)}</option>
              ))}
            </select>
          </label>
          <button className="btn btn-full btn-big">{t.seePrice}</button>
        </form>
      </section>

      {/* Offers the admin marked "show on the home page" */}
      {offers.map((offer) => (
        <p key={offer._id} className="alert offer">
          {translate(offer.name, lang)} · {t.useCode} <b>{offer.code}</b>
        </p>
      ))}

      <h2 className="section-title">{t.howTitle}</h2>
      <section className="features">
        {t.how.map((step, i) => (
          <div key={step.title} className="card">
            <span className="step">{i + 1}</span>
            <h3>{step.title}</h3>
            <p className="muted">{step.text}</p>
          </div>
        ))}
      </section>

      <h2 className="section-title">{t.areasTitle}</h2>
      <div className="chips">
        {areas.map((a) => (
          <span key={a._id} className="chip">{translate(a.name, lang)}</span>
        ))}
      </div>

      {/* Reviews written by customers after a cleaning, shown once an admin approves them */}
      {reviews.length > 0 && (
        <>
          <h2 className="section-title">{t.reviewsTitle}</h2>
          <section className="grid">
            {reviews.map((r) => (
              <div key={r._id} className="card">
                <div className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                <p>{r.comment}</p>
                <p className="muted small">
                  {r.authorName} · {translate(r.service?.name, lang)}
                </p>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}
