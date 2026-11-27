import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { seedDatabase } from './services/seedData.js';
import { startWeeklyEmailCron } from './services/emailCron.js';
import { initWebPush } from './services/pushService.js';
import initSocket from './socket.js';

// Import routers
import authRouter from './routes/auth.js';
import companiesRouter from './routes/companies.js';
import roadmapsRouter from './routes/roadmaps.js';
import questionsRouter from './routes/questions.js';
import interviewsRouter from './routes/interviews.js';
import profileRouter from './routes/profile.js';
import experiencesRouter from './routes/experiences.js';

import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import { 
  strictAiLimiter, 
  generalApiLimiter, 
  authLimiter 
} from './middleware/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

if (!process.env.TAVILY_API_KEY) {
  console.error('\n==================================================');
  console.error('FATAL STARTUP ERROR: Tavily Search API key is missing in .env!');
  console.error('Required: TAVILY_API_KEY');
  console.error('==================================================\n');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5500;

if (process.env.NODE_ENV !== 'production') {
  console.warn('[WARN] NODE_ENV is not "production". Set NODE_ENV=production in your Render environment variables.');
}

const httpServer = http.createServer(app);

// 1. Security & Transport Hardening (Helmet + HSTS + NoSQL Sanitization)
app.use(helmet({
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  frameguard: { action: 'sameorigin' },
  noSniff: true,
  contentSecurityPolicy: false
}));

const ALLOWED_ORIGINS = [
  process.env.CLIENT_URL || 'https://the-placementgrid.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    callback(new Error(`CORS: origin '${origin}' not allowed`));
  },
  credentials: true
}));

// 2. Request body limits & NoSQL Injection mitigation
app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ extended: true, limit: '50kb' }));
app.use(mongoSanitize({ replaceWith: '_' }));

// 3. Multi-tier Rate Limiting
app.use('/api', generalApiLimiter);
app.use('/api/companies/add', strictAiLimiter);
app.use('/api/companies/:id/role-roadmap', strictAiLimiter);
app.use('/api/questions/practice', strictAiLimiter);
app.use('/api/interviews', strictAiLimiter);

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// 4. REST Endpoints
app.use('/api/auth', authLimiter, authRouter);
app.use('/api/companies', companiesRouter);
app.use('/api/roadmaps', roadmapsRouter);
app.use('/api/questions', questionsRouter);
app.use('/api/interviews', interviewsRouter);
app.use('/api/profile', profileRouter);
app.use('/api/experiences', experiencesRouter);

app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    version: '1.0.0',
    env: process.env.NODE_ENV || 'development',
    geminiKeyConfigured: !!process.env.GEMINI_API_KEY,
    groqKeyConfigured: !!process.env.GROQ_API_KEY
  });
});

// Centralized error handling
app.use(errorHandler);

// Start DB connection, run seeding, and fire up server
const startServer = async () => {
  // Connect to DB
  await connectDB();
  
  // Seed Database with initial placement questions, roadmaps and chunks
  await seedDatabase();

  // Initialize Web Push and Nodemailer email crons
  initWebPush();
  startWeeklyEmailCron();

  // Attach Socket.io for the Mock Interview section's live interviewer
  // reaction feature. Gracefully no-ops (frontend just won't show the
  // live-reaction panel) if GROQ_API_KEY isn't configured — see socket.js.
  initSocket(httpServer);

  httpServer.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(`THE_PlacementGRID Backend Running on Port ${PORT}`);
    console.log(`Mode: ${process.env.NODE_ENV || 'development'}`);
    console.log(`Socket.io: live interviewer reaction enabled`);
    console.log(`==================================================`);
  });
};

startServer();
