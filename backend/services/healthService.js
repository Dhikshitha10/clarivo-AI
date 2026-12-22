import { getDatabaseStatus } from '../config/db.js';
import env from '../config/env.js';

export const getSystemHealth = () => ({
  service: 'CLARIVO API',
  tagline: 'Trust through Transparency',
  status: 'operational',
  environment: env.nodeEnv,
  database: getDatabaseStatus(),
  uptimeSeconds: Math.floor(process.uptime()),
  timestamp: new Date().toISOString(),
});
