import rateLimit from 'express-rate-limit';

// Strict AI/RAG Limiter: max 12 requests per minute per IP to protect LLM & Search quotas
export const strictAiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'AI generation threshold reached (12 req/min). Please allow a moment before sending more requests.'
  }
});

// General API Limiter: max 120 requests per minute per IP across standard REST endpoints
export const generalApiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'General API request limit exceeded (120 req/min). Please wait a moment.'
  }
});

// Auth Route Limiter: max 30 requests per 15 minutes to prevent brute-force attacks
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'Too many authentication attempts. Please wait 15 minutes before trying again.'
  }
});
