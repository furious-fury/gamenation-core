import { Request, Response, NextFunction } from 'express';
import { getAuditLogs } from '../middlewares/audit.middleware';
import { requireAdmin } from '../middlewares/admin.middleware';

export const AuditController = {
  /**
   * Get audit logs (admin only)
   */
  async getAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      // This will be handled by the getAuditLogs middleware
      // We just need to ensure the user is an admin
      next();
    } catch (error) {
      next(error);
    }
  },

  /**
   * Get audit logs for a specific entity
   */
  async getEntityAuditLogs(
    req: Request<{ entityType: string; entityId: string }>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { entityType, entityId } = req.params;
      const { page = 1, limit = 20 } = req.query;

      const logs = await AuditService.getLogs({
        page: Number(page),
        limit: Math.min(Number(limit), 100),
        entityType,
        entityId,
      });

      res.json({
        success: true,
        data: logs.data,
        meta: logs.meta,
      });
    } catch (error) {
      next(error);
    }
  },
};
