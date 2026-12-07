// Puts starting data in the database: the admin account, the 10 services and 2 sample messages.
// Run it with:  npm run seed
// Careful: it first deletes the services and contact messages that are already there.
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { ContactMessage, Service, User } from './models/index.js';

dotenv.config({ quiet: true });

// Admin account for testing. Log in with the mobile number 01700000000 and this password.
const ADMIN = { name: 'Site Admin', phone: '+8801700000000', password: 'admin123' };

// The 10 services from the wireframes. Prices are in whole Taka and include VAT.
// There are 3 ways to price a service:
//   hourly   - price per cleaner per hour
//   fixed    - one price for each home size (sizeOptions)
//   per_unit - price per item: a bathroom, a sofa seat, a water tank ... (unitOptions)
const services = [
  {
    slug: 'home-cleaning',
    name: { en: 'Home cleaning', bn: 'বাসা পরিষ্কার' },
    category: 'home',
    shortDescription: { en: 'Regular upkeep of rooms, kitchen and bathrooms.' },
    pricing: { model: 'hourly', hourlyRate: 350, fromPrice: 350, fromPriceUnit: { en: '/ hour', bn: '/ ঘণ্টা' } },
    sortOrder: 1,
  },
  {
    slug: 'deep-cleaning',
    name: { en: 'Deep cleaning', bn: 'ডিপ ক্লিনিং' },
    category: 'home',
    shortDescription: { en: 'Top to bottom, including grills, fans and behind furniture.' },
    pricing: { model: 'fixed', fromPrice: 3500 },
    sizeOptions: [
      { propertyType: 'apartment', code: '1bed', label: { en: '1 bed' }, fixedPrice: 3500 },
      { propertyType: 'apartment', code: '2bed', label: { en: '2 bed' }, fixedPrice: 4500 },
      { propertyType: 'apartment', code: '3bed', label: { en: '3 bed' }, fixedPrice: 6000 },
      { propertyType: 'apartment', code: '4bed', label: { en: '4 bed' }, fixedPrice: 7500 },
      { propertyType: 'duplex', code: 'duplex', label: { en: 'Duplex' }, fixedPrice: 10000 },
    ],
    sortOrder: 2,
  },
  {
    slug: 'kitchen-cleaning',
    name: { en: 'Kitchen cleaning', bn: 'রান্নাঘর পরিষ্কার' },
    category: 'home',
    shortDescription: { en: 'Degreasing the hood, stove, tiles and cabinets.' },
    pricing: { model: 'per_unit', fromPrice: 1800, fromPriceUnit: { en: '/ kitchen', bn: '/ রান্নাঘর' } },
    unitOptions: [{ code: 'kitchen', label: { en: 'Kitchen' }, price: 1800 }],
    sortOrder: 3,
  },
  {
    slug: 'bathroom-cleaning',
    name: { en: 'Bathroom cleaning', bn: 'বাথরুম পরিষ্কার' },
    category: 'home',
    shortDescription: { en: 'Descaling tiles, fittings and floors.' },
    pricing: { model: 'per_unit', fromPrice: 800, fromPriceUnit: { en: '/ bathroom', bn: '/ বাথরুম' } },
    unitOptions: [{ code: 'bathroom', label: { en: 'Bathroom' }, price: 800 }],
    sortOrder: 4,
  },
  {
    slug: 'sofa-carpet-shampoo',
    name: { en: 'Sofa & carpet shampoo', bn: 'সোফা ও কার্পেট শ্যাম্পু' },
    category: 'specialised',
    shortDescription: { en: 'Machine shampoo for sofas, carpets and mattresses.' },
    pricing: { model: 'per_unit', fromPrice: 300, fromPriceUnit: { en: '/ seat', bn: '/ সিট' } },
    unitOptions: [{ code: 'sofa-seat', label: { en: 'Sofa seat' }, price: 300 }],
    sortOrder: 5,
  },
  {
    slug: 'water-tank-cleaning',
    name: { en: 'Water tank cleaning', bn: 'পানির ট্যাংক পরিষ্কার' },
    category: 'specialised',
    shortDescription: { en: 'Rooftop and underground tanks, cleaned and disinfected.' },
    pricing: { model: 'per_unit', fromPrice: 1500, fromPriceUnit: { en: '/ tank', bn: '/ ট্যাংক' } },
    unitOptions: [{ code: 'tank', label: { en: 'Water tank' }, price: 1500 }],
    sortOrder: 6,
  },
  {
    slug: 'office-cleaning',
    name: { en: 'Office cleaning', bn: 'অফিস পরিষ্কার' },
    category: 'office',
    shortDescription: { en: 'Desks, pantry and washrooms, before or after office hours.' },
    pricing: { model: 'hourly', hourlyRate: 400, fromPrice: 400, fromPriceUnit: { en: '/ hour', bn: '/ ঘণ্টা' } },
    sortOrder: 7,
  },
  {
    slug: 'move-in-move-out',
    name: { en: 'Move-in / move-out', bn: 'বাসা বদলের পরিষ্কার' },
    category: 'home',
    shortDescription: { en: 'A full clean of an empty flat when you shift home.' },
    pricing: { model: 'fixed', fromPrice: 4000 },
    sizeOptions: [
      { propertyType: 'apartment', code: '1bed', label: { en: '1 bed' }, fixedPrice: 4000 },
      { propertyType: 'apartment', code: '2bed', label: { en: '2 bed' }, fixedPrice: 5000 },
      { propertyType: 'apartment', code: '3bed', label: { en: '3 bed' }, fixedPrice: 6500 },
      { propertyType: 'apartment', code: '4bed', label: { en: '4 bed' }, fixedPrice: 8000 },
    ],
    sortOrder: 8,
  },
  {
    slug: 'post-construction',
    name: { en: 'Post-construction', bn: 'নির্মাণ-পরবর্তী পরিষ্কার' },
    category: 'specialised',
    shortDescription: { en: 'Dust, paint and cement marks after building or renovation work.' },
    pricing: { model: 'per_unit', fromPrice: 12, fromPriceUnit: { en: '/ sq ft', bn: '/ বর্গফুট' } },
    unitOptions: [{ code: 'sqft', label: { en: 'Square foot' }, price: 12, maxQuantity: 10000 }],
    sortOrder: 9,
  },
  {
    slug: 'part-time-maid',
    name: { en: 'Part-time maid', bn: 'পার্ট-টাইম গৃহকর্মী' },
    category: 'home',
    shortDescription: { en: 'A regular helper, 2 hours a day, six days a week.' },
    pricing: { model: 'fixed', fromPrice: 3500, fromPriceUnit: { en: '/ month', bn: '/ মাস' } },
    sizeOptions: [
      { propertyType: 'apartment', code: 'monthly', label: { en: '2 hours a day, 6 days a week' }, fixedPrice: 3500 },
    ],
    frequencies: ['daily'],
    sortOrder: 10,
  },
];

// Every service gets a photo. The files are in client/public/images/services
// and are named after the slug, for example /images/services/home-cleaning.jpg
for (const service of services) {
  service.images = { thumbnail: `/images/services/${service.slug}.jpg` };
}

// Two sample messages, so the admin inbox is not empty
const messages = [
  {
    name: 'Arif M.',
    phone: '+8801811000000',
    preferredContact: 'whatsapp',
    message: 'We need a quote for cleaning our office in Banani, about 3,000 sq ft, every Friday.',
    consentAt: new Date(),
  },
  {
    name: 'Nusrat J.',
    email: 'nusrat@example.com',
    preferredContact: 'email',
    message: 'আগামী শনিবার কি ডিপ ক্লিনিং করা যাবে? আমাদের ৩ বেডের ফ্ল্যাট, গুলশান ২-এ।',
    language: 'bn',
    status: 'closed',
    consentAt: new Date(),
  },
];

await mongoose.connect(process.env.MONGO_URI);

await Service.deleteMany({});
await Service.insertMany(services);

await ContactMessage.deleteMany({});
await ContactMessage.insertMany(messages);

// Create the admin again with a fresh password hash
await User.deleteOne({ phone: ADMIN.phone });
await User.create({
  name: ADMIN.name,
  phone: ADMIN.phone,
  role: 'admin',
  passwordHash: await bcrypt.hash(ADMIN.password, 10),
});

console.log(`Added ${services.length} services, ${messages.length} messages and the admin account`);
await mongoose.disconnect();
