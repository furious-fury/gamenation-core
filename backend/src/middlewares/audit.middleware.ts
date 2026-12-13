import { Request, Response, NextFunction } from 'express';
import { ActionType, Prisma } from '@prisma/client';
import { AuditService } from '../services/audit.service';

type AuditOptions = {
  action: ActionType;
  entityType: string;
  entityIdParam?: string; // Name of the parameter containing the entity ID
  getEntityId?: (req: Request) => string | undefined;
  getOldData?: (req: Request) => Prisma.InputJsonValue | undefined;
  getNewData?: (req: Request) => Prisma.InputJsonValue | undefined;
};

/**
 * Middleware to audit an action. It logs once the response has been sent, so
 * async handlers have finished and the final status code is known. Only
 * successful (2xx) responses are logged.
 */
export function audit(options: AuditOptions) {
  return (req: Request, res: Response, next: NextFunction) => {
    // Express may reset req.params after the route, so keep a copy.
    const params = { ...req.params };

    // Capture the body passed to res.json, before it is serialised.
    let body: unknown;
    const originalJson = res.json.bind(res);
    res.json = (payload) => {
      body = payload;
      return originalJson(payload);
    };

    res.on('finish', () => {
      if (res.statusCode < 200 || res.statusCode >= 300) return;

      const entityId =
        options.getEntityId?.(req) ??
        (options.entityIdParam ? params[options.entityIdParam] : undefined);
      const responseData = (body as { data?: Prisma.InputJsonValue } | undefined)?.data;

      AuditService.logFromRequest(req, options.action, options.entityType, entityId, {
        oldData: options.getOldData?.(req),
        newData: options.getNewData?.(req) ?? responseData,
      }).catch((error) => console.error('Failed to log audit action:', error));
    });

    next();
  };
}

/**
 * Middleware to get audit logs
 */
export async function getAuditLogs(req: Request, res: Response, next: NextFunction) {
  try {
    const { page = 1, limit = 20, userId, entityType, entityId, action } = req.query;

    const logs = await AuditService.getLogs({
      page: Number(page),
      limit: Math.min(Number(limit), 100), // Cap at 100 items per page
      userId: userId as string,
      entityType: entityType as string,
      entityId: entityId as string,
      action: action as ActionType,
    });

    res.json({
      success: true,
      data: logs.data,
      meta: logs.meta,
    });
  } catch (error) {
    next(error);
  }
}
