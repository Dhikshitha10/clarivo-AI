import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import env from './config/env.js';
import apiRoutes from './routes/index.js';
import { verifyCsrf } from './middleware/csrfMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDistPath = path.resolve(__dirname, '../frontend/dist');
const frontendPublicPath = path.resolve(__dirname, '../frontend/public');
const frontendIndexPath = path.join(frontendDistPath, 'index.html');

const app = express();

// Security headers (configured for same-origin React SPA + Google Fonts + QR/blob previews)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
      },
    },
  })
);

// Cross-origin resource sharing with credentials
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

// Cookie & body parsers
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploaded profile images only (evidence files are strictly private)
app.use('/uploads/profiles', express.static(path.resolve('uploads/profiles')));

// CSRF protection for state-changing API routes
app.use('/api', verifyCsrf, apiRoutes);

// Explicit crawler routes (must never fall back to React index.html)
const sendStaticSeoFile = (filename, contentType) => (_req, res, next) => {
  const distFile = path.join(frontendDistPath, filename);
  const publicFile = path.join(frontendPublicPath, filename);
  const target = fs.existsSync(distFile)
    ? distFile
    : fs.existsSync(publicFile)
      ? publicFile
      : null;

  if (!target) {
    return next();
  }
  res.setHeader('Content-Type', contentType);
  return res.sendFile(target);
};

app.get('/robots.txt', sendStaticSeoFile('robots.txt', 'text/plain; charset=utf-8'));
app.get('/sitemap.xml', sendStaticSeoFile('sitemap.xml', 'application/xml; charset=utf-8'));

// Serve built React frontend from frontend/dist
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));

  // SPA fallback for React Router routes (excluding /api, /uploads, /robots.txt, /sitemap.xml)
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/uploads') ||
      req.path === '/robots.txt' ||
      req.path === '/sitemap.xml'
    ) {
      return next();
    }
    if (fs.existsSync(frontendIndexPath)) {
      return res.sendFile(frontendIndexPath);
    }
    return next();
  });
}

// Global error handling
app.use(notFound);
app.use(errorHandler);

export default app;
