import { Setting, normaliseBdMobile } from '../models/index.js';

// What the website gets: the business details, and whether card payment is switched on
// (it is on when the server has a Stripe key in .env)
function publicSettings(settings) {
  return { ...settings.toObject().business, cardPayment: Boolean(process.env.STRIPE_SECRET_KEY) };
}

// GET /api/settings  (everyone)
// Business details for the footer, the Contact page, the WhatsApp button and the booking page
export async function getSettings(req, res) {
  const settings = await Setting.current(); // the one settings document (made the first time)
  res.json(publicSettings(settings));
}

// PUT /api/settings  (admin)  { hotline, whatsapp, email, messengerUrl, address }
export async function updateSettings(req, res) {
  const { hotline, whatsapp, email, messengerUrl, address } = req.body;

  // The WhatsApp number must be a Bangladeshi mobile number, or empty
  const whatsappNumber = whatsapp ? normaliseBdMobile(whatsapp) : undefined;
  if (whatsapp && !whatsappNumber) {
    return res.status(400).json({ message: 'Enter the WhatsApp number like 01712345678' });
  }

  const settings = await Setting.current();
  settings.business.hotline = hotline;
  settings.business.whatsapp = whatsappNumber;
  settings.business.email = email || undefined;
  settings.business.messengerUrl = messengerUrl;
  settings.business.address = address;
  settings.updatedBy = req.user._id;
  await settings.save();
  res.json(publicSettings(settings));
}
