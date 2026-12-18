import { env } from './env.js';
import ApiError from '../utils/ApiError.js';

export const corsOptions = {
  origin(origin, callback) {
    // Allow requests without an Origin header (curl, server-to-server, Postman)
    if (!origin || env.clientUrls.includes(origin)) {
      return callback(null, true);
    }
    return callback(new ApiError(403, `CORS policy blocked origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
