import { Cleaner, normaliseBdMobile } from '../models/index.js';

// GET /api/cleaners  (admin)
export async function getCleaners(req, res) {
  const cleaners = await Cleaner.find().sort({ name: 1 });
  res.json(cleaners);
}

// POST /api/cleaners  (admin)  { name, phone, gender, nidLast4, verified }
// Only the last 4 digits of the cleaner's NID are saved.
export async function createCleaner(req, res) {
  const { name, gender, nidLast4, verified } = req.body;
  const phone = normaliseBdMobile(req.body.phone);
  if (!phone) {
    return res.status(400).json({ message: 'Enter a valid Bangladeshi mobile number, like 01712345678' });
  }
  const checkedAt = verified ? new Date() : undefined; // NID and police checks done today
  const cleaner = await Cleaner.create({
    name,
    phone,
    gender,
    verification: { nidLast4: nidLast4 || undefined, nidVerifiedAt: checkedAt, policeClearanceAt: checkedAt },
    joinedAt: new Date(),
  });
  res.status(201).json(cleaner);
}

// PUT /api/cleaners/:id  (admin)  { status: 'active' | 'on_leave' | 'inactive' }
// Only active cleaners count as free when customers book
export async function updateCleaner(req, res) {
  const cleaner = await Cleaner.findById(req.params.id);
  if (!cleaner) {
    return res.status(404).json({ message: 'Cleaner not found' });
  }
  cleaner.status = req.body.status;
  await cleaner.save();
  res.json(cleaner);
}
