const app = require('./app');
const config = require('./config/env');
const { connectDB } = require('./config/db');
const { seedDefaultsIfEmpty } = require('./controllers/adminController');
const { seedDefaultCMSIfEmpty } = require('./controllers/cmsController');
const ChatbotService = require('./services/ai/chatbotService');
const whatsappService = require('./services/whatsapp/whatsappService');

const startServer = async () => {
  const host = config.host || '0.0.0.0';
  let server = null;

  try {
    // 1. Start HTTP Server immediately so Phusion Passenger / cPanel health checks succeed (prevents 503)
    server = app.listen(config.port, host, () => {
      console.log(`=================================================`);
      console.log(`  AI Research Assistant Backend API Running!`);
      console.log(`  Host: ${host}`);
      console.log(`  Port: http://${host}:${config.port}`);
      console.log(`  Environment: ${config.nodeEnv}`);
      console.log(`  Health Check: http://${host}:${config.port}/api/health`);
      console.log(`=================================================`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`[Server] Port ${config.port} is already in use. Stop the other running server or change PORT in .env.`);
      } else {
        console.error('[Server] HTTP server error:', err.message);
      }
      process.exit(1);
    });

    // 2. Connect to Database and seed initial settings
    try {
      await connectDB();
      await seedDefaultsIfEmpty();
      await seedDefaultCMSIfEmpty();
      await ChatbotService.seedKnowledgeIfEmpty();
      whatsappService.initIfSavedSession();
    } catch (dbErr) {
      console.error('[Server DB Warning]:', dbErr.message);
      // Background retry loop without crashing the HTTP server
      const retryInterval = setInterval(async () => {
        try {
          console.log('[Server] Retrying background DB connection...');
          await connectDB();
          await seedDefaultsIfEmpty();
          await seedDefaultCMSIfEmpty();
          await ChatbotService.seedKnowledgeIfEmpty();
          clearInterval(retryInterval);
          console.log('[Server] Background DB connection and seeding completed successfully!');
        } catch (retryErr) {
          console.warn('[Server] Background DB retry failed:', retryErr.message);
        }
      }, 5000);
    }

    // Graceful Shutdown
    process.on('SIGTERM', () => {
      console.log('[Server] SIGTERM received. Shutting down gracefully...');
      if (server) {
        server.close(() => {
          console.log('[Server] Process terminated.');
        });
      }
    });
  } catch (err) {
    console.error('[Server] Fatal startup error:', err.message || err);
    if (!server) {
      process.exit(1);
    }
  }
};

// Server entry point - auto reloaded
startServer();
