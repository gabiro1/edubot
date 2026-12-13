import { createHash, createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

import User from '../models/User.js';
import { AppError } from '../middleware/error.middleware.js';
import { sendPasswordResetEmail } from './mail.service.js';

const scrypt = promisify(scryptCallback);
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
const AUTH_SECRET = process.env.AUTH_SECRET || randomBytes(32).toString('hex');
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function hashResetToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email
  };
}

async function hashPassword(password, salt = randomBytes(16)) {
  const derivedKey = await scrypt(password, salt, 64);
  return {
    salt: salt.toString('hex'),
    hash: derivedKey.toString('hex')
  };
}

async function verifyPassword(password, saltHex, hashHex) {
  const derivedKey = await scrypt(password, Buffer.from(saltHex, 'hex'), 64);
  const storedHash = Buffer.from(hashHex, 'hex');

  return storedHash.length === derivedKey.length && timingSafeEqual(storedHash, derivedKey);
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function createToken(user) {
  const payload = encode({
    sub: user._id.toString(),
    email: user.email,
    name: user.name,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS
  });
  const signature = createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function readToken(token) {
  const [payload, signature] = token.split('.');
  if (!payload || !signature) {
    throw new AppError('Invalid authentication token.', 401, 'AUTH_INVALID_TOKEN');
  }

  const expectedSignature = createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  const received = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);

  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    throw new AppError('Invalid authentication token.', 401, 'AUTH_INVALID_TOKEN');
  }

  let payloadData;
  try {
    payloadData = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    throw new AppError('Invalid authentication token.', 401, 'AUTH_INVALID_TOKEN');
  }

  if (!payloadData.exp || payloadData.exp <= Math.floor(Date.now() / 1000)) {
    throw new AppError('Your session has expired. Please sign in again.', 401, 'AUTH_TOKEN_EXPIRED');
  }

  return payloadData;
}

export async function registerUser({ name, email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new AppError('An account with that email already exists.', 409, 'AUTH_EMAIL_EXISTS');
  }

  const { salt, hash } = await hashPassword(password);
  const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordSalt: salt, passwordHash: hash });

  return { token: createToken(user), user: toPublicUser(user) };
}

export async function signInUser({ email, password }) {
  const user = await User.findOne({ email: normalizeEmail(email) });
  const validPassword = user?.passwordSalt && user?.passwordHash
    ? await verifyPassword(password, user.passwordSalt, user.passwordHash)
    : false;

  if (!validPassword) {
    throw new AppError('Email or password is incorrect.', 401, 'AUTH_INVALID_CREDENTIALS');
  }

  return { token: createToken(user), user: toPublicUser(user) };
}

export async function signInWithGoogleCredential(credential) {
  const profile = await verifyGoogleCredential(credential);
  const email = normalizeEmail(profile.email);
  let user = await User.findOne({ $or: [{ googleId: profile.sub }, { email }] });

  if (user) {
    if (!user.googleId) {
      user.googleId = profile.sub;
      await user.save();
    }
  } else {
    user = await User.create({
      name: profile.name || email.split('@')[0],
      email,
      googleId: profile.sub
    });
  }

  return { token: createToken(user), user: toPublicUser(user) };
}

async function verifyGoogleCredential(credential) {
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new AppError('Google sign-in is not configured.', 503, 'GOOGLE_AUTH_NOT_CONFIGURED');
  }

  const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
  const profile = await response.json().catch(() => null);

  const audienceMatches = profile?.aud === process.env.GOOGLE_CLIENT_ID?.trim();
  const emailVerified = profile?.email_verified === 'true' || profile?.email_verified === true;

  if (!response.ok || !audienceMatches || !emailVerified || !profile?.sub || !profile?.email) {
    throw new AppError('Google sign-in could not be verified.', 401, 'GOOGLE_AUTH_INVALID');
  }

  return profile;
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email: normalizeEmail(email) });

  if (!user || !user.passwordHash) {
    return;
  }

  const token = randomBytes(32).toString('hex');
  user.passwordResetTokenHash = hashResetToken(token);
  user.passwordResetExpiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
  await user.save();

  try {
    await sendPasswordResetEmail({ email: user.email, name: user.name, token });
  } catch (error) {
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
    throw error;
  }
}

export async function resetPassword(token, password) {
  const user = await User.findOne({
    passwordResetTokenHash: hashResetToken(token),
    passwordResetExpiresAt: { $gt: new Date() }
  });

  if (!user) {
    throw new AppError('This password reset link is invalid or expired.', 400, 'PASSWORD_RESET_INVALID');
  }

  const { salt, hash } = await hashPassword(password);
  user.passwordSalt = salt;
  user.passwordHash = hash;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();
}

export function getTokenUser(token) {
  return readToken(token);
}
