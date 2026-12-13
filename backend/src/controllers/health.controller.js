import { getDatabaseHealth } from '../config/database.js';

export function getHealth(req, res) {
  const database = getDatabaseHealth();
  const isHealthy = database.status === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? 'ok' : 'degraded',
    service: 'edubot-ai-backend',
    database,
    timestamp: new Date().toISOString()
  });
}
