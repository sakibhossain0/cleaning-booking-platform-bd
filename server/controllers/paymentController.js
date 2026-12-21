import Stripe from 'stripe';
import { Booking, Payment, User, stripeAmount } from '../models/index.js';

// Card payments use Stripe Checkout in test mode: the customer types the card on Stripe's own page,
// so our server never sees the card number. bKash, Nagad and cash are paid after the job and the
// admin records them on the bookings page.

// Saves a successful payment and adds it to the customer's "total spent".
// Used below for cards, and by the admin bookings page for bKash, Nagad and cash.
export async function recordPayment(booking, details) {
  booking.paymentStatus = 'paid';
  await booking.save();
  await Payment.create({
    booking: booking._id,
    customer: booking.customer,
    amount: booking.price.total,
    method: booking.paymentMethod,
    status: 'succeeded',
    paidAt: new Date(),
    ...details, // provider, and for Stripe its payment id
  });
  await User.updateOne({ _id: booking.customer }, { $inc: { 'stats.totalSpent': booking.price.total } });
}

// POST /api/payments/checkout/:bookingId  (logged in)
// Makes a Stripe payment page for one booking and sends back its address
export async function createCheckout(req, res) {
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(400).json({ message: 'Card payment is not available right now' });
  }
  const booking = await Booking.findOne({ _id: req.params.bookingId, customer: req.user._id });
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }
  if (booking.paymentStatus === 'paid' || booking.status === 'cancelled') {
    return res.status(400).json({ message: 'This booking cannot be paid' });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const website = process.env.CLIENT_URL || 'http://localhost:5173';
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'bdt',
          unit_amount: stripeAmount(booking.price.total), // Stripe counts in poisha: ৳2,340 = 234000
          product_data: { name: `${booking.serviceName} (${booking.reference})` },
        },
      },
    ],
    metadata: { bookingId: booking.id }, // so we know which booking was paid
    // Stripe sends the customer back to one of these pages
    success_url: `${website}/my-bookings?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${website}/my-bookings`,
  });
  res.json({ url: session.url });
}

// POST /api/payments/confirm  (logged in)  { sessionId }
// Stripe sends the customer back with the id of the payment page. We ask Stripe if it was paid.
export async function confirmPayment(req, res) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const session = await stripe.checkout.sessions.retrieve(req.body.sessionId);
  if (session.payment_status !== 'paid') {
    return res.status(400).json({ message: 'The payment was not completed' });
  }
  const booking = await Booking.findOne({ _id: session.metadata.bookingId, customer: req.user._id });
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  // Record it only once, even if the page is opened twice
  if (booking.paymentStatus !== 'paid') {
    await recordPayment(booking, {
      provider: 'stripe',
      livemode: session.livemode, // false = test mode
      gatewayRef: session.payment_intent, // Stripe's id for this payment
    });
  }
  res.json({ message: 'Payment received' });
}
