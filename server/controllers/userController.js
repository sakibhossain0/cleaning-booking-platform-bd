import { User } from '../models/index.js';

// GET /api/users  (admin)
// Customers, newest first. stats.bookings and stats.totalSpent are updated when they book and pay.
export async function getCustomers(req, res) {
  const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 });
  res.json(customers);
}

// PUT /api/users/:id  (admin)  { status: 'active' | 'blocked' }
// A blocked customer cannot log in (see login in authController and the protect middleware)
export async function updateCustomer(req, res) {
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' });
  if (!customer) {
    return res.status(404).json({ message: 'Customer not found' });
  }
  customer.status = req.body.status;
  await customer.save();
  res.json(customer);
}
