export const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
export const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';
export const EMAIL_TOKEN_SECRET = process.env.EMAIL_TOKEN_SECRET || 'email-secret-key';
export const EMAIL_TOKEN_EXPIRE = process.env.EMAIL_TOKEN_EXPIRE || '24h';
export const RESET_TOKEN_SECRET = process.env.RESET_TOKEN_SECRET || 'reset-secret-key';
export const RESET_TOKEN_EXPIRE = process.env.RESET_TOKEN_EXPIRE || '1h';

export const EMAIL_FROM = process.env.EMAIL_FROM || 'noreply@scamshield.ai';
export const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

export const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
export const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
export const MAPBOX_TOKEN = process.env.MAPBOX_TOKEN || '';
export const MAPBOX_SECRET = process.env.MAPBOX_SECRET || '';
export const BREVO_API_KEY = process.env.BREVO_API_KEY || '';

export const RATE_LIMIT_WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000');
export const RATE_LIMIT_MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100');
export const AUTH_RATE_LIMIT_MAX = parseInt(process.env.AUTH_RATE_LIMIT_MAX || '5');
