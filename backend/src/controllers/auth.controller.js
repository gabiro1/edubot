import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.utils.js';
import { AppError } from '../middleware/error.middleware.js';
import { registerUser, requestPasswordReset, resetPassword, signInUser, signInWithGoogleCredential } from '../services/auth.service.js';

function readCredentials(body, includeName = false) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (includeName && (name.length < 2 || name.length > 100)) {
    throw new AppError('Name must be between 2 and 100 characters.', 400, 'INVALID_INPUT');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError('Enter a valid email address.', 400, 'INVALID_INPUT');
  }

  if (password.length < 8 || password.length > 128) {
    throw new AppError('Password must be between 8 and 128 characters.', 400, 'INVALID_INPUT');
  }

  return { name, email, password };
}

function readEmail(body) {
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError('Enter a valid email address.', 400, 'INVALID_INPUT');
  }
  return email;
}

function readPassword(body) {
  const password = typeof body?.password === 'string' ? body.password : '';
  if (password.length < 8 || password.length > 128) {
    throw new AppError('Password must be between 8 and 128 characters.', 400, 'INVALID_INPUT');
  }
  return password;
}

export const postRegister = asyncHandler(async (req, res) => {
  const result = await registerUser(readCredentials(req.body, true));
  sendSuccess(res, result, 201);
});

export const postSignIn = asyncHandler(async (req, res) => {
  const result = await signInUser(readCredentials(req.body));
  sendSuccess(res, result);
});

export const postGoogleSignIn = asyncHandler(async (req, res) => {
  if (typeof req.body?.credential !== 'string' || !req.body.credential.trim()) {
    throw new AppError('Google credential is required.', 400, 'INVALID_INPUT');
  }

  const result = await signInWithGoogleCredential(req.body.credential.trim());
  sendSuccess(res, result);
});

export const postForgotPassword = asyncHandler(async (req, res) => {
  await requestPasswordReset(readEmail(req.body));
  sendSuccess(res, { message: 'If an account exists for that email, a reset link has been sent.' });
});

export const postResetPassword = asyncHandler(async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  if (!token) {
    throw new AppError('Reset token is required.', 400, 'INVALID_INPUT');
  }

  await resetPassword(token, readPassword(req.body));
  sendSuccess(res, { message: 'Your password has been reset.' });
});
