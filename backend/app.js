'use strict';

const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const config = require('./config');
const { errorHandler, notFoundApi } = require('./middleware/error-handler');

function createApp() {
  const app = express();

  // nginx ortida ishlaymiz: X-Forwarded-For / X-Forwarded-Proto sarlavhalariga
  // faqat bitta (bizning) proksi-serverdan kelganda ishonamiz.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          // Mahsulot rasmlari tashqi manzillardan (images.unsplash.com va admin kiritgan URL)
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          // HTTPS bor-yo'qligini nginx hal qiladi; bu yerda majburlamaymiz
          upgradeInsecureRequests: null,
        },
      },
      // HSTS ni nginx (HTTPS sozlangan joyda) qo'yadi
      strictTransportSecurity: false,
    })
  );

  // ---------------- API ----------------
  const api = express.Router();
  api.use(express.json({ limit: '20kb' }));
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  api.use('/', require('./routes/catalog'));
  api.use('/orders', require('./routes/orders'));
  api.use('/auth', require('./routes/auth'));
  api.use('/admin', require('./routes/admin'));
  api.use(notFoundApi);

  app.use('/api', api);

  // ---------------- Frontend (statik fayllar) ----------------
  app.use(
    express.static(config.FRONTEND_DIR, {
      extensions: ['html'], // /catalog -> catalog.html
      index: 'index.html', // /admin/ -> admin/index.html
      maxAge: config.isProduction ? '1h' : 0,
      setHeaders(res, filePath) {
        if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
      },
    })
  );

  app.use((req, res) => {
    res.status(404).sendFile(path.join(config.FRONTEND_DIR, '404.html'));
  });

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
