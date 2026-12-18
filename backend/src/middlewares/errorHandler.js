import { env } from '../config/env.js';

const mapKnownError = (err) => {
  if (err.code === 'P2002') {
    return { statusCode: 409, message: 'A record with this value already exists.' };
  }
  if (err.code === 'P2025') {
    return { statusCode: 404, message: 'Requested record was not found.' };
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return { statusCode: 401, message: 'Invalid or expired authentication token.' };
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return { statusCode: 400, message: 'Malformed JSON request payload.' };
  }
  return {
    statusCode: err.statusCode || 500,
    message: err.message || 'Internal server error',
  };
};

export const errorHandler = (err, _req, res, _next) => {
  const { statusCode, message } = mapKnownError(err);

  const response = {
    success: false,
    message,
  };

  if (err.details) {
    response.details = err.details;
  }

  if (env.nodeEnv === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};
