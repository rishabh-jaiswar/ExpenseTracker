import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';

export default async function authMiddleware(req, res, next) {
  const authorization = req.headers.authorization || '';
  const token = authorization.replace(/^Bearer\s+/i, '');

  if (!token || token === authorization) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ success: false, message: 'Authentication is not configured.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload.id) {
      return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
    }
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
  }

  try {
    const user = await User.findById(payload.id).select('-password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Authenticated user no longer exists.' });
    }
    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
    };
    return next();
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: 'Unable to verify authenticated user.' });
  }
}
