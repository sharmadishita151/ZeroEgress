import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { privacyFirewall } from './middleware/privacyFirewall.js';
import { presetsRouter } from './routes/presets.js';
import { auditLogsRouter } from './routes/auditLogs.js';
import { aiRouter } from './routes/ai.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4000;

// Parse allowed client origins (supports comma-separated origins, trims trailing slashes)
const rawOrigins = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const allowedOrigins = rawOrigins
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

// Security Headers via Helmet (strict CSP, HSTS, frame protection)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'", ...allowedOrigins],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    frameguard: { action: 'deny' },
    noSniff: true,
    xssFilter: true,
  })
);

// Strict CORS Configuration
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) {
        return callback(null, true);
      }
      const normalizedOrigin = origin.trim().replace(/\/+$/, '');
      if (
        allowedOrigins.includes(normalizedOrigin) ||
        normalizedOrigin.startsWith('http://localhost:') ||
        normalizedOrigin.startsWith('http://127.0.0.1:') ||
        normalizedOrigin.endsWith('.onrender.com') ||
        normalizedOrigin.endsWith('.vercel.app')
      ) {
        callback(null, true);
      } else {
        callback(
          new Error(
            `CORS_ORIGIN_DENIED: Request origin '${origin}' is not permitted by ZeroEgress privacy control plane.`
          )
        );
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body Parsers with tight size constraints (10kb max control-plane invariant - zero raw files permitted)
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Hard Privacy Firewall Middleware: rejects any payload containing raw document text or PII tokens
app.use(privacyFirewall);

// Rate Limiter for AI endpoints (30 req/min per IP)
const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'TOO_MANY_REQUESTS',
    message: 'Rate limit exceeded: Maximum 30 AI requests per minute.',
  },
});

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    mode: 'zero-pii-control-plane',
    privacyGuarantee: 'Zero raw document text or PII tokens permitted on backend',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/presets', presetsRouter);
app.use('/api/audit-logs', auditLogsRouter);
app.use('/api/ai', aiRateLimiter, aiRouter);

// 404 Handler
app.use((_req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: 'API route does not exist' });
});

// Global Error Handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server Unhandled Error:', err);
  res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: err.message || 'An unexpected error occurred.',
  });
});

// Bind to 0.0.0.0 for Cloud Container Deployments (e.g. Render)
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[ZeroEgress Server] Control Plane listening on 0.0.0.0:${PORT}`);
  console.log(`[Privacy Firewall] Active — Zero raw PII policy strictly enforced.`);
});
