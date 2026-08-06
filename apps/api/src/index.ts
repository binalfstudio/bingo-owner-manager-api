import 'dotenv/config';
import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { generalLimit } from './middleware/rateLimit';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './lib/logger';

import authRoutes     from './routes/auth';
import customerRoutes from './routes/customers';
import packageRoutes  from './routes/packages';
import paymentRoutes  from './routes/payments';
import licenseRoutes  from './routes/licenses';
import rechargeRoutes from './routes/recharge';
import syncRoutes     from './routes/sync';
import reportRoutes   from './routes/reports';

const app: Application = express();
const PORT = process.env.PORT ?? 3001;
const ENV  = process.env.NODE_ENV ?? 'development';

// ── Security ──────────────────────────────────────────────────────────────────
app.use(helmet());
app.set('trust proxy', 1); // required for rate-limit behind Render/Railway proxy

const allowedOrigins = (process.env.CORS_ORIGIN ?? '*').split(',').map(s => s.trim());
app.use(cors({
  origin: allowedOrigins.includes('*') ? '*' : allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Request parsing ───────────────────────────────────────────────────────────
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Logging ───────────────────────────────────────────────────────────────────
app.use(morgan(ENV === 'production' ? 'combined' : 'dev', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));

// ── Global rate limit ─────────────────────────────────────────────────────────
app.use(generalLimit);

// ── Health check (public) ─────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    ok:          true,
    version:     process.env.npm_package_version ?? '1.0.0',
    environment: ENV,
    timestamp:   new Date().toISOString(),
  });
});

// ── API routes ────────────────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/packages',  packageRoutes);
app.use('/api/payments',  paymentRoutes);
app.use('/api/licenses',  licenseRoutes);
app.use('/api/recharge',  rechargeRoutes);
app.use('/api/sync',      syncRoutes);
app.use('/api/reports',   reportRoutes);

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// ── Centralised error handler (must be last) ──────────────────────────────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`Bingo Owner Manager API running on port ${PORT} [${ENV}]`);
});

export default app;
