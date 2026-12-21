import { Addon, Booking, Cleaner, Promotion, Review, Service, ServiceArea, User, PAYMENT_METHODS } from '../models/index.js';
import { recordPayment } from './paymentController.js';

const HOUR = 60 * 60 * 1000; // one hour in milliseconds

// true if the number is between min and max (false for an empty box or text)
function between(value, min, max) {
  return value >= min && value <= max;
}

// Works out the price from the database. The browser only sends the customer's choices
// (service, area, hours, extras, promo code), never a price, so nobody can change what they pay.
// getQuote and createBooking both use it. It returns { error } when a choice is not valid.
async function calculatePrice(body) {
  if (!body.serviceId || !body.areaId) {
    return { error: 'Please choose a service and your area' };
  }
  const service = await Service.findOne({ _id: body.serviceId, isActive: true });
  const area = await ServiceArea.findOne({ _id: body.areaId, isActive: true });
  if (!service || !area) {
    return { error: 'Please choose a service and your area' };
  }

  // 1. The price of the job itself. There are 3 ways to price a service (see seed.js).
  const { pricing } = service;
  let cleaners = pricing.minCleaners; // fixed-price and per-item jobs use the smallest team
  let hours = pricing.minHours; //       and the shortest time
  let size = null;
  let unit = null;
  let quantity = 1;
  let base;

  if (pricing.model === 'hourly') {
    // price per cleaner per hour × cleaners × hours
    cleaners = Number(body.cleaners);
    hours = Number(body.hours);
    if (!between(cleaners, pricing.minCleaners, pricing.maxCleaners) || !between(hours, pricing.minHours, pricing.maxHours)) {
      return { error: 'Please choose the number of cleaners and hours' };
    }
    base = Math.round(pricing.hourlyRate * cleaners * hours);
  } else if (pricing.model === 'fixed') {
    // one price for each home size (the first size if none is chosen)
    size = service.sizeOptions.find((s) => s.code === body.size) || service.sizeOptions[0];
    base = size.fixedPrice;
  } else {
    // per_unit: price of one item (a sofa seat, a water tank ...) × how many
    unit = service.unitOptions[0];
    quantity = Number(body.quantity);
    if (!between(quantity, 1, unit.maxQuantity)) {
      return { error: `Please choose a number from 1 to ${unit.maxQuantity}` };
    }
    base = unit.price * quantity;
  }

  // 2. Extras the customer ticked (each one has a fixed price) and the area's travel fee
  const addons = await Addon.find({ _id: { $in: body.addonIds || [] }, isActive: true });
  const addonsTotal = addons.reduce((sum, addon) => sum + addon.price, 0);
  const subtotal = base + addonsTotal + area.travelFee;

  // 3. Promo code (optional). isUsable() and discountFor() are methods in the Promotion model.
  let promotion = null;
  let discount = 0;
  if (body.promoCode) {
    promotion = await Promotion.findOne({ code: String(body.promoCode).trim().toUpperCase() });
    if (!promotion || !promotion.isUsable()) {
      return { error: 'This promo code is not valid' };
    }
    discount = promotion.discountFor(subtotal);
    if (discount === 0) {
      return { error: `This promo code needs an order of ৳${promotion.minOrder} or more` };
    }
  }

  // 4. Prices include 15% VAT, so the VAT inside the total is 15/115 of it
  const total = subtotal - discount;
  const vat = Math.round((total * 15) / 115);
  return {
    service,
    area,
    size,
    unit,
    quantity,
    cleaners,
    hours,
    addons,
    promotion,
    price: { base, addonsTotal, travelFee: area.travelFee, discount, total, vat },
  };
}

// POST /api/bookings/quote
// The booking page asks for the price every time the customer changes a choice.
export async function getQuote(req, res) {
  const result = await calculatePrice(req.body);
  if (result.error) {
    return res.status(400).json({ message: result.error });
  }
  res.json(result.price);
}

// POST /api/bookings  (logged in)
export async function createBooking(req, res) {
  const result = await calculatePrice(req.body); // the price is worked out again here
  if (result.error) {
    return res.status(400).json({ message: result.error });
  }
  const { service, area, size, unit, quantity, cleaners, hours, addons, promotion, price } = result;
  const { date, time, house, road, flat, landmark, cleanerGender, specialRequests, paymentMethod, language } = req.body;

  // 1. Check the rest of the form
  if (!date || !time) {
    return res.status(400).json({ message: 'Please choose a date and a time' });
  }
  if (!house) {
    return res.status(400).json({ message: 'Please enter your house or holding number' });
  }
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return res.status(400).json({ message: 'Please choose how you want to pay' });
  }
  if (paymentMethod === 'card' && !process.env.STRIPE_SECRET_KEY) {
    return res.status(400).json({ message: 'Card payment is not available right now. Please choose bKash, Nagad or cash.' });
  }

  // 2. Booking rules. Times are Dhaka time, which is 6 hours ahead of UTC (+06:00).
  if (time < '08:00' || time > '17:00') {
    return res.status(400).json({ message: 'Please choose a start time from 8 AM to 5 PM' });
  }
  const startAt = new Date(`${date}T${time}:00+06:00`);
  const endAt = new Date(startAt.getTime() + hours * HOUR);
  const hoursFromNow = (startAt - Date.now()) / HOUR;
  if (isNaN(hoursFromNow)) {
    return res.status(400).json({ message: 'Please choose a valid date and time' });
  }
  if (hoursFromNow < 12) {
    return res.status(400).json({ message: 'Please book at least 12 hours ahead' });
  }
  if (hoursFromNow > 30 * 24) {
    return res.status(400).json({ message: 'You can book up to 30 days ahead' });
  }
  const isFriday = new Date(date).getUTCDay() === 5; // 0 = Sunday ... 5 = Friday
  if (isFriday && time >= '12:30' && time < '14:30') {
    return res.status(400).json({ message: "No start times on Friday from 12:30 to 2:30 PM (Jumu'ah prayer)" });
  }

  // 3. Are enough cleaners free? findClashes() is in the Booking model. null means every
  //    cleaner's jobs. Jobs less than 60 minutes apart clash: the team needs time to travel.
  const clashingJobs = await Booking.findClashes(null, startAt, endAt, 60);
  const busyCleaners = clashingJobs.reduce((sum, job) => sum + job.cleanersCount, 0);
  // Only cleaners of the gender the customer asked for can do this job
  const cleanerFilter = { status: 'active' };
  if (cleanerGender === 'female' || cleanerGender === 'male') {
    cleanerFilter.gender = cleanerGender;
  }
  const suitableCleaners = await Cleaner.countDocuments(cleanerFilter);
  if (suitableCleaners - busyCleaners < cleaners) {
    return res.status(400).json({ message: 'Sorry, this time is fully booked. Please choose another time.' });
  }

  // 4. Save the booking. Names and prices are copied into it, so later changes to a service
  //    or a price do not change what the customer agreed to pay.
  const booking = await Booking.create({
    customer: req.user._id,
    contact: { name: req.user.name, phone: req.user.phone, email: req.user.email },
    language, // 'en' or 'bn'
    serviceArea: area._id,
    service: service._id,
    serviceName: service.name.get('en'),
    pricingModel: service.pricing.model,
    property: { type: service.category === 'office' ? 'office' : 'apartment', sizeCode: size?.code },
    cleanersCount: cleaners,
    durationHours: hours,
    units: unit ? [{ code: unit.code, label: unit.label.get('en'), quantity, unitPrice: unit.price }] : [],
    startAt,
    endAt,
    addons: addons.map((a) => ({ addon: a._id, name: a.name.get('en'), priceType: 'fixed', unitPrice: a.price, total: a.price })),
    cleanerGender,
    specialRequests,
    address: { house, road, flat, landmark, area: area._id, areaName: area.name.get('en') },
    promotion: promotion?._id,
    promoCode: promotion?.code,
    price: { ...price, hourlyRate: service.pricing.hourlyRate },
    paymentMethod,
  });

  // 5. Count the booking on the customer's account and on the promo code
  await User.updateOne({ _id: req.user._id }, { $inc: { 'stats.bookings': 1 } });
  if (promotion) {
    await Promotion.updateOne({ _id: promotion._id }, { $inc: { usedCount: 1 } });
  }
  res.status(201).json(booking);
}

// GET /api/bookings/my  (logged in)
// The customer's bookings, newest first, and the ids of the bookings they already reviewed
export async function getMyBookings(req, res) {
  const bookings = await Booking.find({ customer: req.user._id })
    .sort({ startAt: -1 })
    .populate('service', 'name') // the service and area names in both languages
    .populate('serviceArea', 'name');
  const reviewedIds = await Review.distinct('booking', { customer: req.user._id }); // distinct: just the booking ids
  res.json({ bookings, reviewedIds });
}

// PUT /api/bookings/:id/cancel  (logged in)
// Free cancellation up to 12 hours before the start
export async function cancelBooking(req, res) {
  const booking = await Booking.findOne({ _id: req.params.id, customer: req.user._id });
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }
  if (!['pending', 'confirmed'].includes(booking.status)) {
    return res.status(400).json({ message: 'This booking can no longer be cancelled' });
  }
  if (booking.startAt - Date.now() < 12 * HOUR) {
    return res.status(400).json({ message: 'Less than 12 hours to go. Please call us to cancel.' });
  }
  booking.status = 'cancelled';
  booking.cancellation = { at: new Date(), by: req.user._id, reason: 'Cancelled by the customer' };
  await booking.save();
  res.json(booking);
}

// GET /api/bookings?status=pending  (admin)
// The status filter is optional. The soonest booking comes first.
export async function getAllBookings(req, res) {
  const filter = {};
  if (req.query.status) {
    filter.status = req.query.status;
  }
  const bookings = await Booking.find(filter).sort({ startAt: 1 });
  res.json(bookings);
}

// PUT /api/bookings/:id  (admin)
// The body has one change: { status }, { cleaners: [cleaner ids] } or { paid: true }
export async function updateBooking(req, res) {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }
  const { status, cleaners, paid } = req.body;

  if (status) {
    booking.status = status; // the model only allows the statuses in its list
  }

  if (cleaners) {
    // The server checks every cleaner again: active, the gender the customer asked for,
    // and free at that time (findClashes() keeps 60 minutes free around each job for travel)
    for (const cleanerId of cleaners) {
      const cleaner = await Cleaner.findById(cleanerId);
      if (!cleaner || cleaner.status !== 'active') {
        return res.status(400).json({ message: 'Please choose active cleaners' });
      }
      if (booking.cleanerGender !== 'any' && cleaner.gender !== booking.cleanerGender) {
        return res.status(400).json({ message: `The customer asked for ${booking.cleanerGender} cleaners only` });
      }
      const clashes = await Booking.findClashes(cleanerId, booking.startAt, booking.endAt, 60);
      if (clashes.some((job) => !job._id.equals(booking._id))) {
        return res.status(400).json({ message: `${cleaner.name} has another job at that time` });
      }
    }
    booking.assignedCleaners = cleaners; // the model checks it is not more than the job needs
  }

  booking.$locals.changedBy = req.user._id; // saved in the booking's status history
  await booking.save();

  // bKash, Nagad or cash paid to the team after the job
  if (paid && booking.paymentStatus !== 'paid') {
    await recordPayment(booking, { provider: 'manual' });
  }
  res.json(booking);
}
