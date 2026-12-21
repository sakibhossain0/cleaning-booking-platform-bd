import { Addon, Service, makeSlug } from '../models/index.js';

// GET /api/services?category=home
// Everyone can see the visible services. The category filter is optional.
export async function getServices(req, res) {
  const filter = { isActive: true };
  if (req.query.category) {
    filter.category = req.query.category;
  }
  const services = await Service.find(filter).sort({ sortOrder: 1 });
  res.json(services);
}

// GET /api/services/all  (admin)
// The admin page also needs the hidden services, so it can show them again.
export async function getAllServices(req, res) {
  const services = await Service.find().sort({ sortOrder: 1 });
  res.json(services);
}

// GET /api/services/addons
// Extras the customer can add on the booking page: ceiling fans, inside the fridge ...
export async function getAddons(req, res) {
  const addons = await Addon.find({ isActive: true }).sort({ sortOrder: 1 });
  res.json(addons);
}

// POST /api/services  (admin)
// Adds a service with a price per hour and an optional picture. The 10 starting services come from seed.js.
export async function createService(req, res) {
  const { nameEn, nameBn, category, description, price, image } = req.body;
  if (!nameEn || !category || !price) {
    return res.status(400).json({ message: 'Name, category and price are required' });
  }

  // The slug is the name used in web addresses: "Window cleaning" -> "window-cleaning"
  const slug = makeSlug(nameEn);
  if (await Service.findOne({ slug })) {
    return res.status(400).json({ message: 'A service with this name already exists' });
  }

  const service = await Service.create({
    slug,
    name: { en: nameEn, bn: nameBn }, // English and Bangla
    category,
    shortDescription: { en: description },
    images: { thumbnail: image }, // link to the picture on the service card (optional)
    pricing: {
      model: 'hourly',
      hourlyRate: Number(price),
      fromPrice: Number(price),
      fromPriceUnit: { en: '/ hour', bn: '/ ঘণ্টা' },
    },
    sortOrder: (await Service.countDocuments()) + 1, // put it at the end of the list
  });
  res.status(201).json(service);
}

// PUT /api/services/:id  (admin)
// Changes the "from" price or the picture, or shows / hides the service.
export async function updateService(req, res) {
  const service = await Service.findById(req.params.id);
  if (!service) {
    return res.status(404).json({ message: 'Service not found' });
  }

  const { price, image, isActive } = req.body;
  if (price !== undefined) {
    service.pricing.fromPrice = Number(price);
    if (service.pricing.model === 'hourly') {
      service.pricing.hourlyRate = Number(price); // for hourly services the two prices are the same
    }
  }
  if (image !== undefined) {
    service.images.thumbnail = image; // the new picture link (an empty box removes the picture)
  }
  if (isActive !== undefined) {
    // We hide a service instead of deleting it, so old bookings can still point to it
    service.isActive = isActive;
  }

  await service.save(); // save() checks the model's rules again (whole Taka, not negative ...)
  res.json(service);
}
