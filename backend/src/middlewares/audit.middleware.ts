import { Request, Response, NextFunction } from 'express';
import { ActionType } from '@prisma/client';
import { AuditService } from '../services/audit.service';

type AuditOptions = {
  action: ActionType;
  entityType: string;
  entityIdParam?: string; // Name of the parameter containing the entity ID
  getEntityId?: (req: Request) => string | undefined;
  getOldData?: (req: Request) => any;
  getNewData?: (req: Request) => any;
};

/**
 * Middleware to audit an action
 */
export function audit(options: AuditOptions) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Store the original send function
    const originalSend = res.send;
    let responseBody: any;

    // Override the send function to capture the response
    res.send = function (body?: any): any {
      responseBody = body;
      return originalSend.call(this, body);
    };

    // Move to the next middleware/route handler
    try {
      await next();

      // Only log successful requests (status code 2xx)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          const entityId = options.getEntityId
            ? options.getEntityId(req)
            : options.entityIdParam
            ? req.params[options.entityIdParam]
            : undefined;

          await AuditService.logFromRequest(
            req,
            options.action,
            options.entityType,
            entityId,
            {
              oldData: options.getOldData?.(req),
              newData: options.getNewData?.(req) || responseBody?.data,
            }
          );
        } catch (error) {
          console.error('Failed to log audit action:', error);
          // Don't fail the request if audit logging fails
        }
      }
    } catch (error) {
      // Log the error but let the error handler handle it
      console.error('Error in audit middleware:', error);
      throw error;
    } finally {
      // Restore the original send function
      res.send = originalSend;
    }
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
