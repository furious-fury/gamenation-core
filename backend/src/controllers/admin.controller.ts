import { Request, Response, NextFunction } from 'express';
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

// Get all soft achievements (admin view with additional data)
export const getAllSoftAchievementsAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const softAchievements = await prisma.softAchievement.findMany({
      include: {
        User: { select: { id: true, username: true, email: true } },
        achievement: true,
        nominations: {
          include: {
            user: { select: { id: true, username: true } },
            _count: { select: { votes: true } }
          }
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(softAchievements);
  } catch (error) {
    next(error);
  }
};

// Update soft achievement (admin only)
export const updateSoftAchievement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { title, description, startAt, endAt, isActive } = req.body;

    const updated = await prisma.softAchievement.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description && { description }),
        ...(startAt && { startAt: new Date(startAt) }),
        ...(endAt && { endAt: new Date(endAt) }),
        ...(isActive !== undefined && { isActive }),
      },
      include: {
        User: { select: { id: true, username: true, email: true } },
        achievement: true,
      },
    });

    res.json(updated);
  } catch (error) {
    next(error);
  }
};

// Delete soft achievement (admin only)
export const deleteSoftAchievement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    // First delete all related soft votes
    await prisma.softVote.deleteMany({
      where: {
        nomination: {
          softAchievementId: id
        }
      },
    });

    // Then delete all related nominations
    await prisma.softNomination.deleteMany({
      where: { softAchievementId: id },
    });

    // Finally, delete the soft achievement
    await prisma.softAchievement.delete({
      where: { id },
    });

    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Get all nominations (admin view with additional data)
export const getAllNominationsAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const nominations = await prisma.softNomination.findMany({
      include: {
        user: { select: { id: true, username: true, email: true } },
        softAchievement: true,
        votes: {
          include: {
            user: { select: { id: true, username: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(nominations);
  } catch (error) {
    next(error);
  }
};

// Update a nomination (admin only)
export const updateNomination = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { softAchievementId, userId } = req.body;

    // Check if the nomination exists
    const existingNomination = await prisma.softNomination.findUnique({
      where: { id },
    });

    if (!existingNomination) {
      res.status(404).json({ message: 'Nomination not found' });
      return;
    }

    // Prepare update data
    const updateData: any = {};
    if (softAchievementId) {
      // Verify the soft achievement exists
      const softAchievement = await prisma.softAchievement.findUnique({
        where: { id: softAchievementId },
      });
      if (!softAchievement) {
        res.status(404).json({ message: 'Soft achievement not found' });
        return;
      }
      updateData.softAchievementId = softAchievementId;
    }

    if (userId) {
      // Verify the user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }
      updateData.userId = userId;
    }

    // Check for duplicate nomination if either field is being updated
    if (softAchievementId || userId) {
      const duplicate = await prisma.softNomination.findFirst({
        where: {
          id: { not: id }, // Exclude current nomination
          softAchievementId: softAchievementId || existingNomination.softAchievementId,
          userId: userId || existingNomination.userId,
        },
      });

      if (duplicate) {
        res.status(400).json({ message: 'This user is already nominated for this soft achievement' });
        return;
      }
    }

    // Update the nomination
    const updatedNomination = await prisma.softNomination.update({
      where: { id },
      data: updateData,
      include: {
        user: { select: { id: true, username: true, email: true } },
        softAchievement: true,
        _count: { select: { votes: true } },
      },
    });

    res.json(updatedNomination);
  } catch (error) {
    next(error);
  }
};

// Delete a nomination (admin only)
export const deleteNomination = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    // Check if the nomination exists
    const nomination = await prisma.softNomination.findUnique({
      where: { id },
    });

    if (!nomination) {
      res.status(404).json({ message: 'Nomination not found' });
      return;
    }

    // First delete all votes for this nomination
    await prisma.softVote.deleteMany({
      where: { nominationId: id },
    });

    // Then delete the nomination
    await prisma.softNomination.delete({
      where: { id },
    });

    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

// Update an achievement (admin only)
export const updateAchievement = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, game, categoryId, evidenceUrl, status } = req.body;
    const adminId = req.user?.id;

    if (!adminId) {
      res.status(401).json({ message: 'Admin authentication required' });
      return;
    }

    // Check if achievement exists
    const existingAchievement = await prisma.achievement.findUnique({
      where: { id },
    });

    if (!existingAchievement) {
      res.status(404).json({ message: 'Achievement not found' });
      return;
    }

    // Prepare update data
    const updateData: any = {
      ...(title && { title }),
      ...(description && { description }),
      ...(game && { game }),
      ...(evidenceUrl && { evidenceUrl }),
      ...(status && { status }),
    };

    // If category is being updated, verify it exists
    if (categoryId) {
      const category = await prisma.achievementCategory.findUnique({
        where: { id: categoryId },
      });
      if (!category) {
        res.status(404).json({ message: 'Category not found' });
        return;
      }
      updateData.categoryId = categoryId;
    }

    // Update the achievement
    const updatedAchievement = await prisma.achievement.update({
      where: { id },
      data: updateData,
      include: {
        user: { select: { id: true, username: true, email: true } },
        category: { select: { id: true, name: true } },
        _count: { select: { votes: true } },
      },
    });

    res.json(updatedAchievement);
  } catch (error) {
    console.error('Error updating achievement:', error);
    res.status(500).json({ message: 'Failed to update achievement' });
  }
};

// Delete an achievement (admin only)
export const deleteAchievement = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const adminId = req.user?.id;

    if (!adminId) {
      res.status(401).json({ message: 'Admin authentication required' });
      return;
    }

    // Check if achievement exists
    const achievement = await prisma.achievement.findUnique({
      where: { id },
    });

    if (!achievement) {
      res.status(404).json({ message: 'Achievement not found' });
      return;
    }

    // First delete all votes for this achievement
    await prisma.vote.deleteMany({
      where: { achievementId: id },
    });

    // Then delete the achievement
    await prisma.achievement.delete({
      where: { id },
    });

    res.status(204).end();
  } catch (error) {
    console.error('Error deleting achievement:', error);
    res.status(500).json({ message: 'Failed to delete achievement' });
  }
};
