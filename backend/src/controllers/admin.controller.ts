import { Request, Response, NextFunction } from 'express';
import { AchievementStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { sendAccountDeletionEmail } from '../services/email.service';

// Get all pending achievements for admin review
export const getPendingAchievements = async (req: Request, res: Response): Promise<void> => {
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
export const approveAchievement = async (req: Request, res: Response): Promise<void> => {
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
export const rejectAchievement = async (req: Request, res: Response): Promise<void> => {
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
export const getAdminStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const [
      // User counts
      totalUsers,
      adminUsers,
      moderatorUsers,
      
      // Game counts
      totalGames,
      activeGames,
      
      // Achievement counts
      totalAchievements,
      pendingAchievements,
      approvedAchievements,
      rejectedAchievements,
      
      // Soft Achievement counts
      totalSoftAchievements,
      activeSoftAchievements,
      
      // Event counts
      totalEvents,
      upcomingEvents,
      
      // Player stats
      totalPlayerStats,
      
      // Recent data
      recentGames,
      recentAchievements,
      recentEvents,
      recentSoftAchievements
    ] = await Promise.all([
      // User counts
      prisma.user.count(),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.user.count({ where: { role: 'MODERATOR' } }),
      
      // Game counts
      prisma.game.count(),
      prisma.game.count({ where: { isActive: true } }),
      
      // Achievement counts
      prisma.achievement.count(),
      prisma.achievement.count({ where: { status: AchievementStatus.PENDING } }),
      prisma.achievement.count({ where: { status: AchievementStatus.APPROVED } }),
      prisma.achievement.count({ where: { status: AchievementStatus.REJECTED } }),
      
      // Soft Achievement counts
      prisma.softAchievement.count(),
      prisma.softAchievement.count({
        where: { endAt: { gte: new Date() } }
      }),
      
      // Event counts
      prisma.event.count(),
      prisma.event.count({
        where: { startDate: { gte: new Date() } }
      }),
      
      // Player stats
      prisma.playerStat.count(),
      
      // Recent games
      prisma.game.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          isActive: true,
          _count: {
            select: { achievements: true, events: true }
          }
        }
      }),
      
      // Recent achievements
      prisma.achievement.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { username: true } },
          category: { select: { name: true } },
          game: { select: { title: true } }
        }
      }),
      
      // Upcoming events
      prisma.event.findMany({
        take: 5,
        where: { startDate: { gte: new Date() } },
        orderBy: { startDate: 'asc' },
        include: {
          user: { select: { username: true } },
          game: { select: { title: true } }
        }
      }),
      
      // Active soft achievements
      prisma.softAchievement.findMany({
        take: 5,
        where: { endAt: { gte: new Date() } },
        orderBy: { endAt: 'asc' },
        include: {
          _count: {
            select: { nominations: true }
          },
          User: { select: { username: true } }
        }
      })
    ]);

    res.json({
      stats: {
        users: {
          total: totalUsers,
          admins: adminUsers,
          moderators: moderatorUsers,
          players: totalUsers - adminUsers - moderatorUsers
        },
        games: {
          total: totalGames,
          active: activeGames,
          inactive: totalGames - activeGames
        },
        achievements: {
          total: totalAchievements,
          pending: pendingAchievements,
          approved: approvedAchievements,
          rejected: rejectedAchievements
        },
        softAchievements: {
          total: totalSoftAchievements,
          active: activeSoftAchievements
        },
        events: {
          total: totalEvents,
          upcoming: upcomingEvents
        },
        playerStats: {
          total: totalPlayerStats
        }
      },
      recent: {
        games: recentGames,
        achievements: recentAchievements,
        events: recentEvents,
        softAchievements: recentSoftAchievements
      }
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ message: 'Failed to fetch admin statistics' });
  }
};

// Get all achievements with filtering options
export const getAllAchievementsAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, userId, page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: Prisma.AchievementWhereInput = {};
    if (status && ['PENDING', 'APPROVED', 'REJECTED'].includes(status as string)) {
      where.status = status as AchievementStatus;
    }
    if (userId) {
      where.userId = userId as string;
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
    const updateData: Prisma.SoftNominationUncheckedUpdateInput = {};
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
export const updateAchievement = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, gameId, categoryId, status } = req.body;
    const adminId = req.user?.id;

    if (!adminId) {
      res.status(401).json({ message: 'Admin authentication required' });
      return;
    }

    if (status !== undefined && !Object.values(AchievementStatus).includes(status)) {
      res.status(400).json({ message: 'Invalid status. Must be one of: PENDING, APPROVED, REJECTED' });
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
    const updateData: Prisma.AchievementUncheckedUpdateInput = {
      ...(title && { title }),
      ...(description && { description }),
      ...(status && { status }),
    };

    // If the game is being updated, verify it exists
    if (gameId) {
      const game = await prisma.game.findUnique({ where: { id: gameId } });
      if (!game) {
        res.status(404).json({ message: 'Game not found' });
        return;
      }
      updateData.gameId = gameId;
    }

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
export const deleteAchievement = async (req: Request, res: Response): Promise<void> => {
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

// Get all users (strict admin only)
export const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { role, page = '1', limit = '10', sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Build where clause
    const where: Prisma.UserWhereInput = {};
    if (role && ['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'PLAYER'].includes(role as string)) {
      where.role = role as Role;
    }

    // Validate sort fields to prevent SQL injection
    const validSortFields = ['createdAt', 'updatedAt', 'username', 'email'];
    const sortField = validSortFields.includes(sortBy as string) ? sortBy : 'createdAt';
    const order = sortOrder === 'asc' ? 'asc' : 'desc';

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          username: true,
          fullName: true,
          status: true,
          role: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              achievements: true,
              votes: true,
              softAchievements: true
            }
          }
        },
        orderBy: {
          [sortField as string]: order
        },
        skip,
        take: limitNum
      }),
      prisma.user.count({ where })
    ]);

    res.json({
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    next(error);
  }
};

// Update user role (strict admin only)
export const updateUserRole = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { id } = req.params;
  const { role } = req.body;

  // Validate role
  if (!['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'PLAYER'].includes(role)) {
    res.status(400).json({
      success: false,
      message: 'Invalid role. Must be one of: SUPER_ADMIN, ADMIN, MODERATOR, PLAYER'
    });
    return;
  }

  try {
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id }
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }

    // Only a super admin may grant or modify elevated roles. Promoting anyone to
    // ADMIN/SUPER_ADMIN, or changing a user who already holds one of those roles,
    // requires the caller to be a SUPER_ADMIN.
    const callerIsSuper = req.user?.role === 'SUPER_ADMIN';
    const touchesElevated =
      role === 'ADMIN' ||
      role === 'SUPER_ADMIN' ||
      user.role === 'ADMIN' ||
      user.role === 'SUPER_ADMIN';
    if (touchesElevated && !callerIsSuper) {
      res.status(403).json({
        success: false,
        message: 'Only a super admin can assign or modify admin roles'
      });
      return;
    }

    // Prevent demoting the last admin or last super admin (avoid lockout).
    for (const guarded of ['ADMIN', 'SUPER_ADMIN'] as const) {
      if (user.role === guarded && role !== guarded) {
        const count = await prisma.user.count({ where: { role: guarded } });
        if (count <= 1) {
          res.status(400).json({
            success: false,
            message: `Cannot demote the last ${
              guarded === 'SUPER_ADMIN' ? 'super admin' : 'admin'
            }. Please promote another first.`
          });
          return;
        }
      }
    }

    // Update user role
    const updatedUser = await prisma.user.update({
      where: { id },
      data: { role },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    });

    res.json({
      success: true,
      message: 'User role updated successfully',
      data: updatedUser
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a user (strict admin only)
 * Sends an email notification to the user about the account deletion
 */
export const deleteUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { id } = req.params;
  const { reason = 'Violation of terms of service' } = req.body;

  try {
    // Prevent deleting self
    if (req.user?.id === id) {
      res.status(400).json({ message: 'You cannot delete your own account' });
      return;
    }

    // Find the user first to get their email
    const userToDelete = await prisma.user.findUnique({
      where: { id },
      select: { email: true, role: true }
    });

    if (!userToDelete) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // A super admin account can never be deleted via the API; an admin account
    // can only be deleted by a super admin. (req.user.role is refreshed from the
    // DB by requireStrictAdmin, so this is not a stale JWT value.)
    if (userToDelete.role === 'SUPER_ADMIN') {
      res.status(403).json({ message: 'Super admin accounts cannot be deleted' });
      return;
    }
    if (userToDelete.role === 'ADMIN' && req.user?.role !== 'SUPER_ADMIN') {
      res.status(403).json({ message: 'Only a super admin can delete an admin account' });
      return;
    }

    // Delete the user and all their data (cascading deletes are handled by Prisma)
    await prisma.$transaction([
      // Add any additional cleanup queries here if needed
      prisma.user.delete({
        where: { id },
      }),
    ]);

    // Send deletion email
    try {
      await sendAccountDeletionEmail(userToDelete.email, reason);
    } catch (emailError) {
      console.error('Failed to send deletion email:', emailError);
      // Don't fail the request if email fails
    }

    res.status(200).json({ 
      message: 'User deleted successfully',
      userId: id 
    });
  } catch (error) {
    next(error);
  }
};
