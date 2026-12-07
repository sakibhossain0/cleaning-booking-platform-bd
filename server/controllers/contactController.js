import { ContactMessage, normaliseBdMobile } from '../models/index.js';

// POST /api/contact
// Anyone can send a message from the Contact page, logged in or not.
export async function sendMessage(req, res) {
  const { name, email, message, preferredContact, consent } = req.body;

  // The phone is optional, but if it is given it must be a Bangladeshi mobile number
  let phone;
  if (req.body.phone) {
    phone = normaliseBdMobile(req.body.phone);
    if (!phone) {
      return res.status(400).json({ message: 'Enter a valid Bangladeshi mobile number, like 01712345678' });
    }
  }
  if (!consent) {
    return res.status(400).json({ message: 'Please accept the privacy policy' });
  }

  // The model checks the rest: name and message are required, and a phone or an email is needed
  await ContactMessage.create({
    name,
    phone,
    email: email || undefined,
    message,
    preferredContact,
    consentAt: new Date(), // when the person accepted the privacy policy
  });
  res.status(201).json({ message: 'Thank you! We will get back to you soon.' });
}

// GET /api/contact?status=new  (admin)
// Newest messages first. The status filter is optional.
export async function getMessages(req, res) {
  const filter = {};
  if (req.query.status) {
    filter.status = req.query.status;
  }
  const messages = await ContactMessage.find(filter).sort({ createdAt: -1 });
  res.json(messages);
}

// PUT /api/contact/:id  (admin)
// Changes the status: new -> in_progress -> closed (or spam)
export async function updateMessage(req, res) {
  const contactMessage = await ContactMessage.findById(req.params.id);
  if (!contactMessage) {
    return res.status(404).json({ message: 'Message not found' });
  }
  contactMessage.status = req.body.status;
  await contactMessage.save(); // the model only allows: new, in_progress, closed, spam
  res.json(contactMessage);
}

// DELETE /api/contact/:id  (admin)
export async function deleteMessage(req, res) {
  const contactMessage = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!contactMessage) {
    return res.status(404).json({ message: 'Message not found' });
  }
  res.json({ message: 'Message deleted' });
}
