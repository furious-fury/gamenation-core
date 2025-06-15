import { Request, Response } from 'express';
import { AchievementStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';

// Custom interface for authenticated requests
interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    role: string;
  };
}

// Get all pending achievements for admin review
export const getPendingAchievements = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const achievements = await prisma.achievement.findMany({
      where: { status: AchievementStatus.PENDING },
      include: {
        user: {
          select: { id: true, username: true, email: true }
        },
        category: {
          select: { id: true, name: true }
        },
        votes: {
          include: {
            user: {
              select: { username: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      achievements,
      total: achievements.length
    });
  } catch (error) {
    console.error('Error fetching pending achievements:', error);
    res.status(500).json({ message: 'Failed to fetch pending achievements' });
  }
};

// Approve an achievement
export const approveAchievement = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const adminId = req.user?.id;

    if (!adminId) {
      res.status(401).json({ message: 'Admin authentication required' });
      return;
    }

    const achievement = await prisma.achievement.findUnique({
      where: { id },
      include: {
        user: {
          select: { username: true }
        }
      }
    });

    if (!achievement) {
      res.status(404).json({ message: 'Achievement not found' });
      return;
    }

    if (achievement.status !== AchievementStatus.PENDING) {
      res.status(400).json({ message: 'Achievement is not pending approval' });
      return;
    }

    const updatedAchievement = await prisma.achievement.update({
      where: { id },
      data: {
        status: AchievementStatus.APPROVED,
        verifiedBy: adminId,
        verifiedAt: new Date(),
        rejectionReason: null // Clear any previous rejection reason
      },
      include: {
        user: {
          select: { id: true, username: true, email: true }
        },
        category: {
          select: { name: true }
        }
      }
    });

    res.json({
      message: 'Achievement approved successfully',
      achievement: updatedAchievement
    });
  } catch (error) {
    console.error('Error approving achievement:', error);
    res.status(500).json({ message: 'Failed to approve achievement' });
  }
};

// Reject an achievement
export const rejectAchievement = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const adminId = req.user?.id;

    if (!adminId) {
      res.status(401).json({ message: 'Admin authentication required' });
      return;
    }

    if (!reason || reason.trim().length === 0) {
      res.status(400).json({ message: 'Rejection reason is required' });
      return;
    }

    const achievement = await prisma.achievement.findUnique({
      where: { id },
      include: {
        user: {
          select: { username: true }
        }
      }
    });

    if (!achievement) {
      res.status(404).json({ message: 'Achievement not found' });
      return;
    }

    if (achievement.status !== AchievementStatus.PENDING) {
      res.status(400).json({ message: 'Achievement is not pending approval' });
      return;
    }

    const updatedAchievement = await prisma.achievement.update({
      where: { id },
      data: {
        status: AchievementStatus.REJECTED,
        verifiedBy: adminId,
        verifiedAt: new Date(),
        rejectionReason: reason.trim()
      },
      include: {
        user: {
          select: { id: true, username: true, email: true }
        },
        category: {
          select: { name: true }
        }
      }
    });

    res.json({
      message: 'Achievement rejected',
      achievement: updatedAchievement
    });
  } catch (error) {
    console.error('Error rejecting achievement:', error);
    res.status(500).json({ message: 'Failed to reject achievement' });
  }
};

// Get admin dashboard statistics
export const getAdminStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const [
      totalAchievements,
      pendingCount,
      approvedCount,
      rejectedCount,
      totalUsers,
      recentAchievements
    ] = await Promise.all([
      prisma.achievement.count(),
      prisma.achievement.count({ where: { status: AchievementStatus.PENDING } }),
      prisma.achievement.count({ where: { status: AchievementStatus.APPROVED } }),
      prisma.achievement.count({ where: { status: AchievementStatus.REJECTED } }),
      prisma.user.count(),
      prisma.achievement.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { username: true }
          },
          category: {
            select: { name: true }
          }
        }
      })
    ]);

    res.json({
      stats: {
        achievements: {
          total: totalAchievements,
          pending: pendingCount,
          approved: approvedCount,
          rejected: rejectedCount
        },
        users: {
          total: totalUsers
        }
      },
      recentAchievements
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ message: 'Failed to fetch admin statistics' });
  }
};

// Get all achievements with filtering options
export const getAllAchievementsAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, userId, page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (status && ['PENDING', 'APPROVED', 'REJECTED'].includes(status as string)) {
      where.status = status as AchievementStatus;
    }
    if (userId) {
      where.userId = userId;
    }

    const [achievements, total] = await Promise.all([
      prisma.achievement.findMany({
        where,
        include: {
          user: {
            select: { id: true, username: true, email: true }
          },
          category: {
            select: { name: true }
          },
          votes: {
            include: {
              user: {
                select: { username: true }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum
      }),
      prisma.achievement.count({ where })
    ]);

    res.json({
      achievements,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching achievements:', error);
    res.status(500).json({ message: 'Failed to fetch achievements' });
  }
};
