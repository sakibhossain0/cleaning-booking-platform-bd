import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Home and office cleaning in Dhaka</p>
          <h1>A spotless home, without the hassle</h1>
          <p className="lead">
            Trained, NID-verified cleaners. Clear prices with VAT included. Pay by card, bKash, Nagad or cash.
          </p>
          <div className="actions">
            <Link to="/services" className="btn btn-big">See our services</Link>
            <Link to="/contact" className="btn btn-light btn-big">Contact us</Link>
          </div>
        </div>

        <div className="card">
          <h3>Why Dhaka families choose us</h3>
          <ul className="checklist">
            <li>NID and police-checked cleaners</li>
            <li>Female cleaners on request</li>
            <li>Free cancellation up to 12 hours before</li>
            <li>Gulshan, Banani, Dhanmondi, Uttara and more</li>
          </ul>
        </div>
      </section>

      <section className="features">
        <div className="card">
          <h3>Verified cleaners</h3>
          <p className="muted">Every cleaner is trained and checked before their first job.</p>
        </div>
        <div className="card">
          <h3>Clear prices</h3>
          <p className="muted">You see the full price before you book. 15% VAT is included.</p>
        </div>
        <div className="card">
          <h3>Pay your way</h3>
          <p className="muted">Card, bKash, Nagad, or cash after the job.</p>
        </div>
      </section>
    </>
  );
}
