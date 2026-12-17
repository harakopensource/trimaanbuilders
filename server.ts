import 'dotenv/config';
import express from 'express';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createServer as createViteServer } from 'vite';
import { connectDatabase } from './server/db.ts';
import { seedDatabaseIfEmpty } from './server/seed.ts';
import { Property, Location } from './server/models/index.ts';
import authRoutes from './server/routes/auth.ts';
import propertyRoutes from './server/routes/properties.ts';
import interactionRoutes from './server/routes/interactions.ts';
import uploadRoutes from './server/routes/upload.ts';
import adminRoutes from './server/routes/admin.ts';
import publicRoutes from './server/routes/public.ts';

const PORT = 3000;

async function startServer() {
  await connectDatabase();
  await seedDatabaseIfEmpty();

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: true,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 80,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please try again shortly.' },
  });

  const inquiryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down.' },
  });

  // Static media routes
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));
  app.use('/demo-media', express.static(path.resolve(process.cwd(), 'src/assets/images')));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, brand: 'Trimaan Real Estate And Developer' });
  });

  // API Routes
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/properties', propertyRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', inquiryLimiter, interactionRoutes);
  app.use('/api', publicRoutes);

  // SEO: robots.txt
  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /dashboard/',
        'Disallow: /login',
        'Disallow: /register',
        'Disallow: /api/',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  // SEO: dynamic XML sitemap
  app.get('/sitemap.xml', async (req, res) => {
    try {
      const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(
        /\/$/,
        ''
      );
      const [properties, locations] = await Promise.all([
        Property.find({ approvalStatus: 'APPROVED' }).select('slug updatedAt').lean(),
        Location.find().select('slug').lean(),
      ]);

      const staticPaths = [
        '/',
        '/buy',
        '/rent',
        '/commercial',
        '/residential',
        '/plots-land',
        '/agricultural-land',
        '/about',
        '/contact',
        '/sitemap',
      ];

      const urls: string[] = [
        ...staticPaths.map(
          (p) => `<url><loc>${baseUrl}${p}</loc><changefreq>weekly</changefreq></url>`
        ),
        ...locations.flatMap((l) => [
          `<url><loc>${baseUrl}/property/buy/${l.slug}</loc><changefreq>daily</changefreq></url>`,
          `<url><loc>${baseUrl}/property/rent/${l.slug}</loc><changefreq>daily</changefreq></url>`,
          `<url><loc>${baseUrl}/property/commercial/${l.slug}</loc><changefreq>daily</changefreq></url>`,
        ]),
        ...properties.map(
          (p) =>
            `<url><loc>${baseUrl}/property/${p.slug}</loc><lastmod>${new Date(
              p.updatedAt
            ).toISOString()}</lastmod><changefreq>weekly</changefreq></url>`
        ),
      ];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
        '\n'
      )}\n</urlset>`;

      res.header('Content-Type', 'application/xml');
      res.send(xml);
    } catch {
      res.status(500).send('Failed to generate sitemap');
    }
  });

  // Vite Dev Middleware or Production Static Build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Trimaan Real Estate running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
