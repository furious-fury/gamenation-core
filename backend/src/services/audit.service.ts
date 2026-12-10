import { ActionType, Prisma } from '@prisma/client';
import { Request } from 'express';
import { prisma } from '../lib/prisma';

type AuditLogData = {
  action: ActionType;
  entityType: string;
  entityId?: string;
  oldData?: Prisma.InputJsonValue;
  newData?: Prisma.InputJsonValue;
  ipAddress?: string | null;
  userAgent?: string | null;
  userId: string;
};

export class AuditService {
  /**
   * Log an action to the audit log
   */
  static async logAction(data: AuditLogData) {
    try {
      return await prisma.auditLog.create({
        data: {
          action: data.action,
          entityType: data.entityType,
          entityId: data.entityId,
          // An absent JSON field is stored as NULL. Prisma's types do not allow
          // a plain null here.
          oldData: data.oldData,
          newData: data.newData,
          ipAddress: data.ipAddress || null,
          userAgent: data.userAgent || null,
          userId: data.userId,
        },
      });
    } catch (error) {
      console.error('Failed to log audit action:', error);
      // Don't throw to avoid breaking the main operation
      return null;
    }
  }

  /**
   * Create an audit log from an Express request
   */
  static async logFromRequest(
    req: Request,
    action: ActionType,
    entityType: string,
    entityId?: string,
    data?: { oldData?: Prisma.InputJsonValue; newData?: Prisma.InputJsonValue }
  ) {
    const userId = req.user?.id;
    if (!userId) return null;

    return this.logAction({
      action,
      entityType,
      entityId,
      oldData: data?.oldData,
      newData: data?.newData,
      ipAddress: req.ip || req.ips[0] || req.socket.remoteAddress,
      userAgent: req.get('user-agent'),
      userId,
    });
  }

  /**
   * Get audit logs with pagination and filtering
   */
  static async getLogs({
    page = 1,
    limit = 20,
    userId,
    entityType,
    entityId,
    action,
  }: {
    page?: number;
    limit?: number;
    userId?: string;
    entityType?: string;
    entityId?: string;
    action?: ActionType;
  }) {
    const skip = (page - 1) * limit;

    const where = {
      ...(userId && { userId }),
      ...(entityType && { entityType }),
      ...(entityId && { entityId }),
      ...(action && { action }),
    };

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      data: logs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
