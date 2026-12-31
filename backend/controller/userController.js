import User from '../models/userModel.js';
import validator from 'validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const TOKEN_EXPIRE = '24h';

const createToken = (userId) => jwt.sign(
  { id: userId },
  process.env.JWT_SECRET,
  { expiresIn: TOKEN_EXPIRE },
);

const toPublicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
});

const handleError = (res, error) => {
  console.error(error);
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: 'Email is already in use.' });
  }
  return res.status(500).json({ success: false, message: 'Unable to process the user request.' });
};

export async function registerUser(req, res) {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
  }
  if (!validator.isEmail(email)) {
    return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
  }

  try {
    if (await User.findOne({ email })) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
    });
    return res.status(201).json({
      success: true,
      token: createToken(user._id),
      user: toPublicUser(user),
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function loginUser(req, res) {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    return res.json({
      success: true,
      token: createToken(user._id),
      user: toPublicUser(user),
    });
  } catch (error) {
    return handleError(res, error);
  }
}

export async function getCurrentUser(req, res) {
  return res.json({
    success: true,
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
    },
  });
}

export async function updateCurrentUser(req, res) {
  const name = String(req.body?.name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  if (!name || !email) {
    return res.status(400).json({ success: false, message: 'Name and email are required.' });
  }
  if (!validator.isEmail(email)) {
    return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
  }

  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    user.name = name;
    user.email = email;
    await user.save();
    return res.json({ success: true, user: toPublicUser(user) });
  } catch (error) {
    return handleError(res, error);
  }
}
