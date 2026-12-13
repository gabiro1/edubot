import { AppError } from '../middleware/error.middleware.js';

const IDENTIFIER_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

export function readString(value, fieldName, options = {}) {
  const {
    minLength = 1,
    maxLength = 1_000,
    optional = false
  } = options;

  if (optional && (value === undefined || value === null || value === '')) {
    return undefined;
  }

  if (typeof value !== 'string') {
    throw new AppError(`${fieldName} must be a string.`, 400, 'INVALID_INPUT');
  }

  const normalizedValue = value.trim();

  if (normalizedValue.length < minLength || normalizedValue.length > maxLength) {
    throw new AppError(
      `${fieldName} must be between ${minLength} and ${maxLength} characters.`,
      400,
      'INVALID_INPUT'
    );
  }

  return normalizedValue;
}

export function readIdentifier(value, fieldName) {
  const identifier = readString(value, fieldName, { maxLength: 100 });

  if (!IDENTIFIER_PATTERN.test(identifier)) {
    throw new AppError(`${fieldName} contains invalid characters.`, 400, 'INVALID_INPUT');
  }

  return identifier;
}

export function readInteger(value, fieldName, { min, max }) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new AppError(
      `${fieldName} must be an integer between ${min} and ${max}.`,
      400,
      'INVALID_INPUT'
    );
  }

  return value;
}

export function readEnum(value, fieldName, allowedValues) {
  if (typeof value !== 'string' || !allowedValues.includes(value)) {
    throw new AppError(
      `${fieldName} must be one of: ${allowedValues.join(', ')}.`,
      400,
      'INVALID_INPUT'
    );
  }

  return value;
}

