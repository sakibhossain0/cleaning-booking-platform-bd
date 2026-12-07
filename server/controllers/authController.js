import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, normaliseBdMobile } from '../models/index.js';

// Makes a login token (JWT) that holds the user's id. It stops working after 7 days.
function createToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// POST /api/auth/register
export async function register(req, res) {
  const { name, password } = req.body;
  const phone = normaliseBdMobile(req.body.phone); // "01712345678" -> "+8801712345678", or null
  const email = req.body.email ? req.body.email.trim().toLowerCase() : undefined; // optional

  // 1. Check the form data
  if (!name || !password) {
    return res.status(400).json({ message: 'Please enter your name and a password' });
  }
  if (!phone) {
    return res.status(400).json({ message: 'Enter a valid Bangladeshi mobile number, like 01712345678' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'The password must be at least 6 characters' });
  }

  // 2. The mobile number and the email can belong to one account only
  if (await User.findOne({ phone })) {
    return res.status(400).json({ message: 'This mobile number is already registered' });
  }
  if (email && (await User.findOne({ email }))) {
    return res.status(400).json({ message: 'This email is already registered' });
  }

  // 3. Save a hash of the password, never the password itself.
  //    10 is the cost: how much work bcrypt does, so guessing passwords is slow.
  const passwordHash = await bcrypt.hash(password, 10);

  // 4. Create the user. Everyone who registers is a customer; admins are added by seed.js.
  const user = await User.create({ name, phone, email, passwordHash });

  // 5. Send back a token, so the new user is logged in straight away.
  //    The User model removes passwordHash when it turns the user into JSON.
  res.status(201).json({ token: createToken(user), user });
}

// POST /api/auth/login
export async function login(req, res) {
  const phone = normaliseBdMobile(req.body.phone);
  const password = req.body.password || '';

  // 1. Find the user by mobile number. passwordHash is hidden by default (select: false),
  //    so we ask for it with +passwordHash.
  const user = await User.findOne({ phone }).select('+passwordHash');

  // 2. bcrypt hashes the typed password and compares it with the saved hash.
  //    We give the same message in both cases, so nobody can find out which numbers have an account.
  if (!user || !(await bcrypt.compare(password, user.passwordHash || ''))) {
    return res.status(401).json({ message: 'Wrong mobile number or password' });
  }
  if (user.status === 'blocked') {
    return res.status(403).json({ message: 'This account is blocked. Please contact us.' });
  }

  // 3. Remember when they logged in, then send back a token
  user.lastLoginAt = new Date();
  await user.save();
  res.json({ token: createToken(user), user });
}

// GET /api/auth/me
// The protect middleware runs first. It checks the token and puts the user in req.user.
export function getMe(req, res) {
  res.json({ user: req.user });
}
