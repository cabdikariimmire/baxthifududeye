const app = require('./app');
const config = require('./config/env');
const { initDatabase } = require('./config/initDatabase');
const { seedDefaultsIfEmpty } = require('./controllers/adminController');
const { seedDefaultCMSIfEmpty } = require('./controllers/cmsController');
const ChatbotService = require('./services/ai/chatbotService');

const startServer = async () => {
  try {
    await initDatabase();
    await seedDefaultsIfEmpty();
    await seedDefaultCMSIfEmpty();
    await ChatbotService.seedKnowledgeIfEmpty();

    const host = config.host || '0.0.0.0';
    const server = app.listen(config.port, host, () => {
      console.log(`=================================================`);
      console.log(`  AI Research Assistant Backend API Running!`);
      console.log(`  Host: ${host}`);
      console.log(`  Port: http://${host}:${config.port}`);
      console.log(`  Environment: ${config.nodeEnv}`);
      console.log(`  Health Check: http://${host}:${config.port}/api/health`);
      console.log(`=================================================`);
    });


    // Graceful Shutdown
    process.on('SIGTERM', () => {
      console.log('[Server] SIGTERM received. Shutting down gracefully...');
      server.close(() => {
        console.log('[Server] Process terminated.');
      });
    });
  } catch (err) {
    // Distinguish DB connection errors from other startup errors
    const isDBError = err.message && (err.message.includes('MYSQL') || err.message.includes('ER_') || err.message.includes('ECONNREFUSED'));
    if (isDBError) {
      console.error('[Server] FATAL: Cannot start server — MySQL database connection failed.');
      console.error('[Server]', err.message);
    } else {
      console.error('[Server] Fatal startup error:', err.message || err);
    }
    process.exit(1);
  }
};

startServer();
