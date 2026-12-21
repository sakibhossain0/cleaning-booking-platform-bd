import { Promotion } from '../models/index.js';

// GET /api/promotions/active  (everyone)
// Offers for the home page: marked "show on website" and usable now (isUsable() is in the Promotion model)
export async function getActivePromotions(req, res) {
  const promotions = await Promotion.find({ showOnWebsite: true });
  res.json(promotions.filter((p) => p.isUsable()));
}

// GET /api/promotions  (admin)
export async function getPromotions(req, res) {
  const promotions = await Promotion.find().sort({ createdAt: -1 });
  res.json(promotions);
}

// POST /api/promotions  (admin)
// A promo code with a percentage off or an amount of Taka off. The model checks that only one is set.
export async function createPromotion(req, res) {
  const { code, name, percentOff, amountOff, minOrder, endsAt, showOnWebsite } = req.body;
  if (!code) {
    return res.status(400).json({ message: 'Please enter a code' });
  }
  const promotion = await Promotion.create({
    code,
    name: { en: name || code },
    percentOff: Number(percentOff) || undefined, // an empty box means "not used"
    amountOff: Number(amountOff) || undefined,
    minOrder: Number(minOrder) || 0,
    endsAt: endsAt ? new Date(`${endsAt}T23:59:59+06:00`) : undefined, // the end of that day in Dhaka
    showOnWebsite,
  });
  res.status(201).json(promotion);
}

// PUT /api/promotions/:id  (admin)  { isActive }
export async function updatePromotion(req, res) {
  const promotion = await Promotion.findById(req.params.id);
  if (!promotion) {
    return res.status(404).json({ message: 'Promotion not found' });
  }
  promotion.isActive = req.body.isActive;
  await promotion.save();
  res.json(promotion);
}
