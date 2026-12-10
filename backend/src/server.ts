import { app } from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './database/prisma';
import { runOverdueDebtCheck } from './jobs/reminder.job';

async function bootstrap() {
  try {
    await connectDatabase();
    console.log('Connected to PostgreSQL database.');

    // Run initial overdue debt status check
    runOverdueDebtCheck().catch((err) => {
      console.warn('Overdue debt check skipped:', err?.message);
    });
  } catch (err) {
    console.error('Failed to connect to PostgreSQL on startup:', err);
    process.exit(1);
  }

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Family Expense Manager API running on http://0.0.0.0:${env.PORT}${env.API_PREFIX}`);
    console.log(`Swagger documentation available at http://localhost:${env.PORT}/api/docs`);
  });

  const shutdown = async () => {
    console.log('Shutting down server...');
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap();
