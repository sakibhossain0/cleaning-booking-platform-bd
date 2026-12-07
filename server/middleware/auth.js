import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

// protect: lets the request continue only if it has a valid login token.
// The React app sends the token in a header like this:  Authorization: Bearer <token>
export async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'Please log in first' });
  }

  // jwt.verify checks the signature and the expiry date. It throws an error if the token is
  // fake, changed or expired.
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Your login has expired, please log in again' });
  }

  // The token holds the user's id. Load that user from the database.
  const user = await User.findById(payload.id);
  if (!user || user.status === 'blocked') {
    return res.status(401).json({ message: 'Please log in again' });
  }

  req.user = user; // the next function (the controller) can now use req.user
  next();
}

// adminOnly: use it after protect. Only users with the role "admin" can continue.
export function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only admins can do this' });
  }
  next();
}
