import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';

// Logger spécialisé pour l'audit de sécurité
const auditLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [
    // Fichier d'audit séparé
    new DailyRotateFile({
      filename: 'logs/audit-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '90d', // Conserver 90 jours d'audit
      format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
    }),

    // Console en développement
    ...(process.env.NODE_ENV === 'development'
      ? [
          new winston.transports.Console({
            format: winston.format.combine(winston.format.colorize(), winston.format.simple()),
          }),
        ]
      : []),
  ],
});

export class AuditLogger {
  /**
   * Log une action d'authentification
   */
  static logAuthAction(
    action: string,
    success: boolean,
    details: {
      userId?: string;
      ip?: string;
      userAgent?: string;
      email?: string;
      phone?: string;
      error?: string;
    }
  ) {
    auditLogger.info('AUTH_ACTION', {
      action,
      success,
      ...details,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log un accès à une ressource sensible
   */
  static logResourceAccess(
    resource: string,
    action: string,
    details: {
      userId: string;
      userRole: string;
      ip: string;
      userAgent?: string;
      resourceId?: string;
      success: boolean;
      error?: string;
    }
  ) {
    auditLogger.info('RESOURCE_ACCESS', {
      resource,
      action,
      ...details,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log une modification de données sensibles
   */
  static logDataModification(
    table: string,
    action: string,
    details: {
      userId: string;
      recordId: string;
      ip: string;
      userAgent?: string;
      oldValues?: any;
      newValues?: any;
      success: boolean;
      error?: string;
    }
  ) {
    auditLogger.info('DATA_MODIFICATION', {
      table,
      action,
      ...details,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log une tentative de sécurité (injection, etc.)
   */
  static logSecurityIncident(
    type: string,
    severity: 'low' | 'medium' | 'high' | 'critical',
    details: {
      ip: string;
      userAgent?: string;
      payload?: string;
      endpoint?: string;
      userId?: string;
      description: string;
      metadata?: any;
    }
  ) {
    auditLogger.warn('SECURITY_INCIDENT', {
      type,
      severity,
      ...details,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Log une action administrative
   */
  static logAdminAction(
    action: string,
    details: {
      adminId: string;
      adminRole: string;
      ip: string;
      userAgent?: string;
      targetUserId?: string;
      targetResource?: string;
      success: boolean;
      error?: string;
      metadata?: any;
    }
  ) {
    auditLogger.info('ADMIN_ACTION', {
      action,
      ...details,
      timestamp: new Date().toISOString(),
    });
  }
}

export default auditLogger;
