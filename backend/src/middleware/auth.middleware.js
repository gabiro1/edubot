import { AppError } from './error.middleware.js';
import { getTokenUser } from '../services/auth.service.js';

export function requireAuth(req, res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    next(new AppError('Sign in is required.', 401, 'AUTH_REQUIRED'));
    return;
  }

  try {
    req.user = getTokenUser(token);
    next();
  } catch (error) {
    next(error);
  }
}

export function optionalAuth(req, res, next) {
  const authorization = req.get('authorization') || '';

  if (!authorization) {
    next();
    return;
  }

  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    next(new AppError('Invalid authorization header.', 401, 'AUTH_INVALID_TOKEN'));
    return;
  }

  try {
    req.user = getTokenUser(token);
    next();
  } catch (error) {
    next(error);
  }
}
