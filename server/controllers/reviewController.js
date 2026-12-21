import { Booking, Review } from '../models/index.js';

// GET /api/reviews  (everyone)
// The 6 newest approved reviews, for the home page
export async function getReviews(req, res) {
  const reviews = await Review.find({ status: 'approved' }).sort({ createdAt: -1 }).limit(6).populate('service', 'name');
  res.json(reviews);
}

// POST /api/reviews  (logged in)  { bookingId, rating, comment }
// Customers review a cleaning after it is completed. An admin checks it before it is shown.
export async function createReview(req, res) {
  const booking = await Booking.findOne({ _id: req.body.bookingId, customer: req.user._id });
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }
  if (booking.status !== 'completed') {
    return res.status(400).json({ message: 'You can review a cleaning after it is completed' });
  }
  if (await Review.findOne({ booking: booking._id })) {
    return res.status(400).json({ message: 'You have already reviewed this cleaning' });
  }

  // Only the first name and the first letter of the last name are shown: "Nusrat Jahan" -> "Nusrat J."
  const [firstName, lastName] = req.user.name.trim().split(' ');
  const authorName = lastName ? `${firstName} ${lastName[0]}.` : firstName;

  await Review.create({
    booking: booking._id,
    customer: req.user._id,
    service: booking.service,
    cleaners: booking.assignedCleaners,
    authorName,
    rating: Number(req.body.rating), // the model only allows whole numbers from 1 to 5
    comment: req.body.comment,
    language: req.body.language,
  });
  res.status(201).json({ message: 'Thank you! Your review will appear on the website after a quick check.' });
}

// GET /api/reviews/all  (admin)
export async function getAllReviews(req, res) {
  const reviews = await Review.find().sort({ createdAt: -1 }).populate('service', 'name');
  res.json(reviews);
}

// PUT /api/reviews/:id  (admin)  { status: 'approved' | 'rejected' }
export async function updateReview(req, res) {
  const review = await Review.findById(req.params.id);
  if (!review) {
    return res.status(404).json({ message: 'Review not found' });
  }
  review.status = req.body.status;
  await review.save();
  res.json(review);
}
