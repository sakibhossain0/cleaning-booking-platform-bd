import { ServiceArea, makeSlug } from '../models/index.js';

// GET /api/areas  (everyone)
// The Dhaka areas we serve, for the booking page and the home page
export async function getAreas(req, res) {
  const areas = await ServiceArea.find({ isActive: true }).sort({ sortOrder: 1 });
  res.json(areas);
}

// GET /api/areas/all  (admin)
// Hidden areas too, so the admin can show them again
export async function getAllAreas(req, res) {
  const areas = await ServiceArea.find().sort({ sortOrder: 1 });
  res.json(areas);
}

// POST /api/areas  (admin)  { nameEn, nameBn, travelFee }
export async function createArea(req, res) {
  const { nameEn, nameBn, travelFee } = req.body;
  if (!nameEn) {
    return res.status(400).json({ message: 'Please enter the name of the area' });
  }
  const area = await ServiceArea.create({
    name: { en: nameEn, bn: nameBn },
    slug: makeSlug(nameEn), // "Gulshan 2" -> "gulshan-2"
    travelFee: Number(travelFee) || 0,
    sortOrder: (await ServiceArea.countDocuments()) + 1, // put it at the end of the list
  });
  res.status(201).json(area);
}

// PUT /api/areas/:id  (admin)  { travelFee } or { isActive }
export async function updateArea(req, res) {
  const area = await ServiceArea.findById(req.params.id);
  if (!area) {
    return res.status(404).json({ message: 'Area not found' });
  }
  if (req.body.travelFee !== undefined) {
    area.travelFee = Number(req.body.travelFee);
  }
  if (req.body.isActive !== undefined) {
    area.isActive = req.body.isActive; // hidden areas are not offered on the booking page
  }
  await area.save();
  res.json(area);
}
