import { Booking, ContactMessage, Payment, Review, User, ACTIVE_STATUSES, TIMEZONE } from '../models/index.js';

// GET /api/dashboard  (admin)
// The numbers on the admin dashboard
export async function getDashboard(req, res) {
  // Today in Dhaka, like "2026-12-18" (the en-CA date format is year-month-day)
  const today = new Date().toLocaleDateString('en-CA', { timeZone: TIMEZONE });
  const startOfToday = new Date(`${today}T00:00:00+06:00`);
  const startOfTomorrow = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(`${today.slice(0, 7)}-01T00:00:00+06:00`);

  // Money received this month, in total and for each way of paying
  const payments = await Payment.find({ status: 'succeeded', paidAt: { $gte: startOfMonth } });
  let revenueThisMonth = 0;
  const revenueByMethod = { card: 0, bkash: 0, nagad: 0, cash: 0 };
  for (const payment of payments) {
    revenueThisMonth += payment.amount;
    revenueByMethod[payment.method] += payment.amount;
  }

  res.json({
    bookingsToday: await Booking.countDocuments({ startAt: { $gte: startOfToday, $lt: startOfTomorrow }, status: { $ne: 'cancelled' } }),
    revenueThisMonth,
    revenueByMethod,
    withoutCleaners: await Booking.countDocuments({ status: { $in: ACTIVE_STATUSES }, assignedCleaners: { $size: 0 } }),
    notPaidYet: await Booking.countDocuments({ status: 'completed', paymentStatus: { $ne: 'paid' } }),
    newMessages: await ContactMessage.countDocuments({ status: 'new' }),
    reviewsToCheck: await Review.countDocuments({ status: 'pending' }),
    customers: await User.countDocuments({ role: 'customer' }),
    nextJobs: await Booking.find({ startAt: { $gte: new Date() }, status: { $in: ACTIVE_STATUSES } }).sort({ startAt: 1 }).limit(5),
  });
}
