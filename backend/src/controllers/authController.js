import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import { getAuth } from 'firebase-admin/auth';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import User from '../models/User.js';

function firebaseAdminAuth() {
  if (!getApps().length) {
    const options = {};
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      options.credential = cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON));
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      // firebase-admin uses Application Default Credentials from this file.
    } else {
      throw new Error('Firebase Admin credentials are not configured.');
    }
    if (process.env.FIREBASE_PROJECT_ID) options.projectId = process.env.FIREBASE_PROJECT_ID;
    initializeApp(options);
  }
  return getAuth();
}

function makeToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

function publicUser(user) {
  const email = user.email?.endsWith('@phone.horsehaven.local') ? '' : user.email;
  return { id: user._id, name: user.name, email: email || '', role: user.role || 'OWNER', phone: user.phone || '', clinicName: user.clinicName || '' };
}

export async function phoneLogin(req, res, next) {
  try {
    const authorization = req.get('authorization') || '';
    const firebaseToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!firebaseToken) return res.status(401).json({ message: 'Firebase phone verification is required.' });

    let decoded;
    try {
      decoded = await firebaseAdminAuth().verifyIdToken(firebaseToken);
    } catch (error) {
      if (error.message === 'Firebase Admin credentials are not configured.') {
        return res.status(503).json({ message: 'Phone sign-in is not configured on the server yet.' });
      }
      return res.status(401).json({ message: 'Phone verification could not be confirmed. Please try again.' });
    }
    const phone = decoded.phone_number;
    if (!phone || decoded.firebase?.sign_in_provider !== 'phone') {
      return res.status(401).json({ message: 'Sign in with a verified phone number to continue.' });
    }

    let user = await User.findOne({ phone }).select('+password name email role phone clinicName isActive');
    if (!user) {
      const name = req.body?.name?.trim();
      if (!name || name.length < 2) return res.status(400).json({ message: 'Enter your name to register this phone number.' });
      const phoneDigits = phone.replace(/\D/g, '');
      const randomPassword = randomBytes(32).toString('hex');
      user = await User.create({
        name,
        email: `${phoneDigits}@phone.horsehaven.local`,
        password: await bcrypt.hash(randomPassword, 12),
        phone,
        role: 'OWNER'
      });
    }
    if (user.isActive === false) return res.status(403).json({ message: 'This account is inactive. Contact your stable administrator.' });
    return res.json({ token: makeToken(user._id.toString()), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'Name, email and password are required.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must contain at least 8 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(409).json({ message: 'This email is already registered.' });

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password: hashedPassword, role: 'OWNER' });
    return res.status(201).json({ token: makeToken(user._id.toString()), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password name email role phone clinicName isActive');
    const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;
    if (!user || !passwordMatches || user.isActive === false) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }

    return res.json({ token: makeToken(user._id.toString()), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ message: 'Enter your current and new password.' });
    if (newPassword.length < 8) return res.status(400).json({ message: 'New password must contain at least 8 characters.' });

    const user = await User.findById(req.user._id).select('+password');
    const matches = user ? await bcrypt.compare(currentPassword, user.password) : false;
    if (!matches) return res.status(400).json({ message: 'Current password is incorrect.' });
    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();
    return res.json({ message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
}
