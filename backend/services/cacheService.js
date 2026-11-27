import NodeCache from 'node-cache';

// In-Memory TTL Cache Instance
// checkperiod: checks for expired keys every 10 minutes
const cache = new NodeCache({ stdTTL: 7200, checkperiod: 600 });

export const CACHE_TTL = {
  COMPANY_PROFILE: 86400, // 24 hours
  ROLE_ROADMAP: 21600,    // 6 hours
  SEARCH_SNIPPET: 7200,   // 2 hours
  LEADERBOARD: 300        // 5 minutes
};

export const getCache = (key) => cache.get(key);

export const setCache = (key, value, ttl = 7200) => cache.set(key, value, ttl);

export const delCache = (key) => cache.del(key);

export const flushCache = () => cache.flushAll();

export const cacheMiddleware = (keyGenerator, ttl = 7200) => {
  return (req, res, next) => {
    // If client requested a force-refresh, skip cache
    if (req.query.refresh === 'true' || req.headers['x-cache-refresh'] === 'true') {
      res.setHeader('X-Cache', 'BYPASS');
      return next();
    }

    const key = typeof keyGenerator === 'function' ? keyGenerator(req) : req.originalUrl;
    const cachedData = cache.get(key);

    if (cachedData !== undefined) {
      res.setHeader('X-Cache', 'HIT');
      return res.json(cachedData);
    }

    res.setHeader('X-Cache', 'MISS');

    // Intercept res.json to store into cache
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cache.set(key, body, ttl);
      }
      return originalJson(body);
    };

    next();
  };
};

export default cache;
