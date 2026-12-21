import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { formatTaka, translate } from '../format.js';

// Start times, every hour from 8 AM to 5 PM (Dhaka time)
const TIMES = [
  { value: '08:00', label: '8:00 AM' },
  { value: '09:00', label: '9:00 AM' },
  { value: '10:00', label: '10:00 AM' },
  { value: '11:00', label: '11:00 AM' },
  { value: '12:00', label: '12:00 PM' },
  { value: '13:00', label: '1:00 PM' },
  { value: '14:00', label: '2:00 PM' },
  { value: '15:00', label: '3:00 PM' },
  { value: '16:00', label: '4:00 PM' },
  { value: '17:00', label: '5:00 PM' },
];

// The date in Dhaka some days from today, like "2026-12-19" (the format of date inputs)
function dhakaDate(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
}

// range(1, 4) -> [1, 2, 3, 4], for the cleaners and hours dropdowns
function range(from, to) {
  const numbers = [];
  for (let n = from; n <= to; n++) {
    numbers.push(n);
  }
  return numbers;
}

export default function Book({ t, lang, settings }) {
  const [params] = useSearchParams(); // ?service=...&area=... from the home or services page
  const navigate = useNavigate();
  const [areas, setAreas] = useState([]);
  const [services, setServices] = useState([]);
  const [addons, setAddons] = useState([]);
  const [form, setForm] = useState({
    areaId: params.get('area') || '',
    serviceId: params.get('service') || '',
    cleaners: 1,
    hours: 2,
    size: '',
    quantity: 1,
    date: '',
    time: '',
    addonIds: [],
    cleanerGender: 'any',
    specialRequests: '',
    house: '',
    road: '',
    flat: '',
    landmark: '',
    promoCode: '',
    paymentMethod: 'cash',
  });
  const [promoInput, setPromoInput] = useState(''); // what is typed in the promo box, used when Apply is clicked
  const [price, setPrice] = useState(null); // the price the server worked out
  const [priceError, setPriceError] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false); // stops a double click from booking twice

  // Load the areas, services and extras for the form
  useEffect(() => {
    api('/areas').then((data) => setAreas(data)).catch((err) => setError(err.message));
    api('/services').then((data) => setServices(data)).catch((err) => setError(err.message));
    api('/services/addons').then((data) => setAddons(data)).catch((err) => setError(err.message));
  }, []);

  // Ask the server for the price every time a choice that changes the price changes
  useEffect(() => {
    if (!form.areaId || !form.serviceId) {
      setPrice(null); // no price until both are chosen
      return;
    }
    api('/bookings/quote', 'POST', form)
      .then((data) => {
        setPrice(data);
        setPriceError('');
      })
      .catch((err) => {
        setPrice(null);
        setPriceError(err.message);
      });
  }, [form.areaId, form.serviceId, form.cleaners, form.hours, form.size, form.quantity, form.addonIds, form.promoCode]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  // Tick or untick an extra
  function toggleAddon(id) {
    const addonIds = form.addonIds.includes(id) ? form.addonIds.filter((x) => x !== id) : [...form.addonIds, id];
    setForm({ ...form, addonIds });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const booking = await api('/bookings', 'POST', { ...form, language: lang });
      if (form.paymentMethod === 'card') {
        // Card: go to Stripe's payment page. Stripe sends the customer back to My bookings.
        const data = await api('/payments/checkout/' + booking._id, 'POST');
        window.location.href = data.url;
      } else {
        navigate('/my-bookings?booked=' + booking.reference);
      }
    } catch (err) {
      setError(err.message);
      setSending(false);
      window.scrollTo(0, 0); // the message is at the top of the page
    }
  }

  const service = services.find((s) => s._id === form.serviceId); // the chosen service
  const isFriday = form.date && new Date(form.date).getUTCDay() === 5;
  // No start times on Friday from 12:30 to 2:30 PM (Jumu'ah prayer). The server checks it too.
  const times = isFriday ? TIMES.filter((time) => time.value < '12:30' || time.value >= '14:30') : TIMES;
  // Card is offered only when the server has a Stripe key (settings.cardPayment)
  const methods = Object.keys(t.methods).filter((method) => method !== 'card' || settings.cardPayment);

  return (
    <>
      <h1>{t.quickTitle}</h1>
      <p className="muted">{t.bookLead}</p>
      {error && <p className="alert alert-error">{error}</p>}

      <form className="book-layout" onSubmit={handleSubmit}>
        <div>
          <section className="card">
            <h2><span className="step">1</span> {t.steps[0]}</h2>
            <select name="areaId" value={form.areaId} onChange={handleChange} required>
              <option value="">{t.select}</option>
              {areas.map((a) => (
                <option key={a._id} value={a._id}>{translate(a.name, lang)}</option>
              ))}
            </select>
          </section>

          <section className="card">
            <h2><span className="step">2</span> {t.steps[1]}</h2>
            <select name="serviceId" value={form.serviceId} onChange={handleChange} required>
              <option value="">{t.select}</option>
              {services.map((s) => (
                <option key={s._id} value={s._id}>{translate(s.name, lang)}</option>
              ))}
            </select>
          </section>

          {/* Step 3 depends on how the chosen service is priced */}
          {service && (
            <section className="card">
              <h2><span className="step">3</span> {t.steps[2]}</h2>

              {service.pricing.model === 'hourly' && (
                <div className="row-2">
                  <label>
                    {t.cleaners}
                    <select name="cleaners" value={form.cleaners} onChange={handleChange}>
                      {range(service.pricing.minCleaners, service.pricing.maxCleaners).map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t.hours}
                    <select name="hours" value={form.hours} onChange={handleChange}>
                      {range(service.pricing.minHours, service.pricing.maxHours).map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              {service.pricing.model === 'fixed' && (
                <label>
                  {t.homeSize}
                  <select name="size" value={form.size} onChange={handleChange}>
                    {service.sizeOptions.map((s) => (
                      <option key={s.code} value={s.code}>
                        {translate(s.label, lang)} · {formatTaka(s.fixedPrice, lang)}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {service.pricing.model === 'per_unit' && (
                <label>
                  {t.quantity} ({translate(service.unitOptions[0].label, lang)})
                  <input
                    type="number"
                    name="quantity"
                    min="1"
                    max={service.unitOptions[0].maxQuantity}
                    value={form.quantity}
                    onChange={handleChange}
                  />
                </label>
              )}
            </section>
          )}

          <section className="card">
            <h2><span className="step">4</span> {t.steps[3]}</h2>
            <div className="row-2">
              <label>
                {t.date}
                <input type="date" name="date" min={dhakaDate(1)} max={dhakaDate(30)} value={form.date} onChange={handleChange} required />
              </label>
              <label>
                {t.time}
                <select name="time" value={form.time} onChange={handleChange} required>
                  <option value="">{t.select}</option>
                  {times.map((time) => (
                    <option key={time.value} value={time.value}>{time.label}</option>
                  ))}
                </select>
              </label>
            </div>
            {isFriday && <p className="muted small">{t.fridayNote}</p>}
          </section>

          <section className="card">
            <h2><span className="step">5</span> {t.steps[4]}</h2>
            <div className="form-grid">
              {addons.map((a) => (
                <label key={a._id} className="checkbox">
                  <input type="checkbox" checked={form.addonIds.includes(a._id)} onChange={() => toggleAddon(a._id)} />
                  <span>
                    {translate(a.name, lang)} <span className="muted">+{formatTaka(a.price, lang)}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="card">
            <h2><span className="step">6</span> {t.steps[5]}</h2>
            <label>
              {t.whoComes}
              <select name="cleanerGender" value={form.cleanerGender} onChange={handleChange}>
                <option value="any">{t.genders.any}</option>
                <option value="female">{t.genders.female}</option>
                <option value="male">{t.genders.male}</option>
              </select>
            </label>
            <label>
              {t.requests}
              <textarea name="specialRequests" rows="2" value={form.specialRequests} onChange={handleChange} />
            </label>
          </section>

          <section className="card">
            <h2><span className="step">7</span> {t.steps[6]}</h2>
            <div className="row-2">
              <label>
                {t.house}
                <input name="house" value={form.house} onChange={handleChange} required />
              </label>
              <label>
                {t.road}
                <input name="road" value={form.road} onChange={handleChange} />
              </label>
              <label>
                {t.flat}
                <input name="flat" value={form.flat} onChange={handleChange} />
              </label>
              <label>
                {t.landmark}
                <input name="landmark" value={form.landmark} onChange={handleChange} />
              </label>
            </div>
          </section>

          <section className="card">
            <h2><span className="step">8</span> {t.steps[7]}</h2>
            <p className="field-title">{t.promo}</p>
            <div className="promo">
              <input aria-label={t.promo} value={promoInput} onChange={(e) => setPromoInput(e.target.value)} />
              <button type="button" className="btn btn-light" onClick={() => setForm({ ...form, promoCode: promoInput })}>
                {t.apply}
              </button>
            </div>

            <p className="field-title">{t.payHow}</p>
            {methods.map((method) => (
              <label key={method} className={form.paymentMethod === method ? 'checkbox pay-option pay-option-active' : 'checkbox pay-option'}>
                <input type="radio" name="paymentMethod" value={method} checked={form.paymentMethod === method} onChange={handleChange} />
                <span>
                  <b>{t.methods[method]}</b>
                  <br />
                  <span className="muted small">{t.methodNotes[method]}</span>
                </span>
              </label>
            ))}

            <label className="checkbox">
              <input type="checkbox" required />
              {t.terms}
            </label>
          </section>
        </div>

        {/* The price, worked out by the server. It changes as the customer chooses. */}
        <aside className="card summary">
          <h2>{t.summary}</h2>
          {!price && <p className="muted">{priceError || t.choosePrompt}</p>}
          {price && (
            <>
              <div className="summary-row"><span>{t.job}</span><span>{formatTaka(price.base, lang)}</span></div>
              {price.addonsTotal > 0 && (
                <div className="summary-row"><span>{t.extras}</span><span>{formatTaka(price.addonsTotal, lang)}</span></div>
              )}
              {price.travelFee > 0 && (
                <div className="summary-row"><span>{t.travelFee}</span><span>{formatTaka(price.travelFee, lang)}</span></div>
              )}
              {price.discount > 0 && (
                <div className="summary-row"><span>{t.discount}</span><span>−{formatTaka(price.discount, lang)}</span></div>
              )}
              <div className="summary-total"><span>{t.total}</span><b>{formatTaka(price.total, lang)}</b></div>
              <p className="muted small">{t.vatIncluded}: {formatTaka(price.vat, lang)}</p>
            </>
          )}
          <button className="btn btn-full btn-big" disabled={!price || sending}>
            {form.paymentMethod === 'card' ? t.goToPayment : t.confirm}
          </button>
        </aside>
      </form>
    </>
  );
}
