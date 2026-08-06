import winston from 'winston';

const { combine, timestamp, colorize, printf, json } = winston.format;

const devFormat = printf(({ level, message, timestamp: ts, ...meta }) => {
  const extra = Object.keys(meta).length ? ' ' + JSON.stringify(meta) : '';
  return `${ts} [${level}] ${message}${extra}`;
});

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL ?? 'info',
  format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })),
  transports: [
    process.env.NODE_ENV === 'production'
      ? new winston.transports.Console({ format: combine(timestamp(), json()) })
      : new winston.transports.Console({ format: combine(colorize(), timestamp({ format: 'HH:mm:ss' }), devFormat) }),
  ],
});
