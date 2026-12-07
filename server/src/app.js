const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const resourceRoutes = require('./routes/resourceRoutes');
const { AppError, notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(helmet());

  const defaultOrigin =
    process.env.NODE_ENV === 'production' ? '*' : 'http://localhost:5173';
  const allowedOrigins = (process.env.CLIENT_ORIGIN || defaultOrigin)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(
          new AppError(`Origin ${origin} is not allowed by CORS policy.`, 403, 'CORS_FORBIDDEN')
        );
      },
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many requests from this IP. Please try again shortly.',
        details: null,
      },
    },
  });
  app.use('/api', apiLimiter);

  // Root service info endpoint
  app.get('/', (req, res) => {
    res.json({
      success: true,
      service: 'LearningResource Checker API',
      status: 'ok',
      health: '/api/health',
      resources: '/api/resources',
    });
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  // Resource REST API
  app.use('/api/resources', resourceRoutes);

  // 404 & centralized error handler
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;

