import { Request, Response } from 'express';
import { PlayerService } from '../services/player.service';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { z } from 'zod';
import { isAdminRole } from '../utils/roles';
import { playerUpdateSchema } from '../validators/player.validator';

const PROFILE_SELECT = {
  id: true,
  username: true,
  displayName: true,
  email: true,
  role: true,
  bio: true,
  avatar: true,
  socials: { select: { platform: true, url: true } },
  createdAt: true,
  updatedAt: true,
} as const;

/**
 * Save a profile update. Socials live in the Social table, one row per
 * platform: a URL upserts that row and an empty string deletes it. The user
 * update runs last so the returned profile includes the new socials.
 */
const saveProfile = async (userId: string, body: z.infer<typeof playerUpdateSchema>) => {
  const { socials, ...fields } = body;
  const socialWrites = Object.entries(socials ?? {}).map(
    ([platform, url]) =>
      url
        ? prisma.social.upsert({
            where: { userId_platform: { userId, platform } },
            create: { userId, platform, url },
            update: { url },
          })
        : prisma.social.deleteMany({ where: { userId, platform } })
  );

  const results = await prisma.$transaction([
    ...socialWrites,
    prisma.user.update({ where: { id: userId }, data: fields, select: PROFILE_SELECT }),
  ]);
  return results[results.length - 1];
};

/**
 * True when the caller owns the account or is an admin. Uses the caller's
 * current role from the database, because the role in the JWT may be stale.
 */
const isOwnerOrAdmin = async (req: Request, ownerId: string) => {
  if (!req.user) return false;
  if (req.user.id === ownerId) return true;
  const caller = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { role: true },
  });
  return isAdminRole(caller?.role);
};

export class PlayerController {
  /**
   * Get current user's profile
   */
  static async getMyProfile(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      
      const userId = req.user.id;
      const profile = await PlayerService.getPlayerProfile(userId);
      res.json(profile);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      res.status(500).json({ error: 'Failed to fetch user profile' });
    }
  }

  /**
   * Get a player's public profile by username
   */
  static async getPlayerProfile(req: Request, res: Response) {
    try {
      const { username } = req.params;
      
      // Find user by username
      const user = await prisma.user.findUnique({
        where: { username },
        select: { id: true },
      });

      if (!user) {
        return res.status(404).json({ error: 'Player not found' });
      }

      // Get the profile
      const profile = await PlayerService.getPlayerProfile(user.id);
      
      // For public profiles, remove private information. recentActivity comes
      // from the audit log (logins, admin actions), which is not public.
      const { email, recentActivity, ...publicProfile } = profile;
      
      res.json(publicProfile);
    } catch (error) {
      console.error('Error fetching player profile:', error);
      res.status(500).json({ error: 'Failed to fetch player profile' });
    }
  }

  /**
   * Get player stats by game
   */
  static async getPlayerGameStats(req: Request, res: Response) {
    try {
      const { username, gameId } = req.params;
      
      // Find user by username
      const user = await prisma.user.findUnique({
        where: { username },
        select: { id: true },
      });

      if (!user) {
        return res.status(404).json({ error: 'Player not found' });
      }

      // Verify game exists
      const game = await prisma.game.findUnique({
        where: { id: gameId },
        select: { id: true },
      });

      if (!game) {
        return res.status(404).json({ error: 'Game not found' });
      }

      // Get game-specific stats
      const stats = await PlayerService.getPlayerGameStats(user.id, gameId);
      res.json(stats);
    } catch (error) {
      console.error('Error fetching player game stats:', error);
      res.status(500).json({ error: 'Failed to fetch player game stats' });
    }
  }

  /**
   * Get player achievements
   */
  static async getPlayerAchievements(req: Request, res: Response) {
    try {
      const { username } = req.params;
      const { status, limit = '10', offset = '0' } = req.query as {
        status?: 'PENDING' | 'APPROVED' | 'REJECTED';
        limit?: string;
        offset?: string;
      };
      
      // Find user by username
      const user = await prisma.user.findUnique({
        where: { username },
        select: { id: true },
      });

      if (!user) {
        return res.status(404).json({ error: 'Player not found' });
      }

      // The owner and admins may see every status and filter by it. Everyone
      // else sees approved achievements only. (status is validated by the route.)
      const where: Prisma.AchievementWhereInput = {
        userId: user.id,
        status: (await isOwnerOrAdmin(req, user.id)) ? status : 'APPROVED',
      };

      // Parse pagination parameters
      const take = Math.min(parseInt(limit, 10) || 10, 100);
      const skip = parseInt(offset, 10) || 0;

      // Get achievements with pagination
      const [achievements, total] = await Promise.all([
        prisma.achievement.findMany({
          where,
          select: {
            id: true,
            title: true,
            description: true,
            status: true,
            createdAt: true,
            verifiedAt: true,
            rejectionReason: true,
            game: {
              select: {
                id: true,
                title: true,
              },
            },
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take,
          skip,
        }),
        prisma.achievement.count({ where }),
      ]);

      res.json({
        data: achievements,
        meta: {
          total,
          limit: take,
          offset: skip,
        },
      });
    } catch (error) {
      console.error('Error fetching player achievements:', error);
      res.status(500).json({ error: 'Failed to fetch player achievements' });
    }
  }

  /**
   * Get player activity feed
   */
  static async getPlayerActivity(req: Request, res: Response) {
    try {
      const { username } = req.params;
      const { limit = '10', offset = '0' } = req.query as {
        limit?: string;
        offset?: string;
      };
      
      // Find user by username
      const user = await prisma.user.findUnique({
        where: { username },
        select: { id: true },
      });

      if (!user) {
        return res.status(404).json({ error: 'Player not found' });
      }

      // The activity comes from the audit log, a security record: only the
      // account owner or an admin may read it.
      if (!(await isOwnerOrAdmin(req, user.id))) {
        return res.status(403).json({ error: 'You can only view your own activity' });
      }

      // Parse pagination parameters
      const take = Math.min(parseInt(limit, 10) || 10, 100);
      const skip = parseInt(offset, 10) || 0;

      // Get activity with pagination
      const [activities, total] = await Promise.all([
        prisma.auditLog.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: 'desc' },
          take,
          skip,
          select: {
            id: true,
            action: true,
            entityType: true,
            entityId: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        }),
        prisma.auditLog.count({ where: { userId: user.id } }),
      ]);

      res.json({
        data: activities,
        meta: {
          total,
          limit: take,
          offset: skip,
        },
      });
    } catch (error) {
      console.error('Error fetching player activity:', error);
      res.status(500).json({ error: 'Failed to fetch player activity' });
    }
  }

  /**
   * Update current user's profile
   */
  static async updateMyProfile(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      // Roles change only through PUT /admin/users/:id/role, which enforces the
      // super admin rules. Status and full name are admin-only fields.
      const updateData = { ...req.body };
      delete updateData.role;
      if (!isAdminRole(req.user?.role)) {
        delete updateData.status;
        delete updateData.fullName;
      }

      const updatedUser = await saveProfile(userId, updateData);

      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating profile:', error);
      res.status(500).json({ error: 'Failed to update profile' });
    }
  }

  /**
   * Update any user's profile (admin only)
   */
  static async updatePlayerProfile(req: Request, res: Response) {
    try {
      // Only allow admins to update other users
      if (!req.user || !isAdminRole(req.user.role)) {
        return res.status(403).json({ error: 'Forbidden: Admin access required' });
      }

      const userId = req.params.id;
      if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Only a super admin may modify another admin or super admin account
      if (isAdminRole(user.role) && req.user.id !== userId && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ error: 'Cannot modify other admin accounts' });
      }

      // Roles change only through PUT /admin/users/:id/role
      const updateData = { ...req.body };
      delete updateData.role;

      const updatedUser = await saveProfile(userId, updateData);

      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating user profile:', error);
      res.status(500).json({ error: 'Failed to update user profile' });
    }
  }

  /**
   * Delete user account
   */
  static async deleteUserAccount(req: Request, res: Response) {
    try {
      const requestingUserId = req.user?.id;
      const targetUserId = req.params.userId;
      
      if (!requestingUserId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: targetUserId },
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Super admin accounts are never deleted through the API, not even by
      // their owner, so the platform can't lose its last super admin this way.
      if (user.role === 'SUPER_ADMIN') {
        return res.status(403).json({ error: 'Super admin accounts cannot be deleted' });
      }

      const isOwner = requestingUserId === targetUserId;

      if (!isOwner) {
        // Read the caller's current role: the JWT role may be up to an hour old.
        const caller = await prisma.user.findUnique({
          where: { id: requestingUserId },
          select: { role: true },
        });

        if (!isAdminRole(caller?.role)) {
          return res.status(403).json({ error: 'You do not have permission to delete this account' });
        }

        // Only a super admin may delete another admin
        if (user.role === 'ADMIN' && caller?.role !== 'SUPER_ADMIN') {
          return res.status(403).json({ error: 'Cannot delete another admin account' });
        }
      }

      // Delete the user and related data (handled by Prisma's onDelete: Cascade)
      await prisma.user.delete({
        where: { id: targetUserId },
      });

      return res.status(200).json({ message: 'Account deleted successfully' });
    } catch (error) {
      console.error('Error deleting user account:', error);
      return res.status(500).json({ error: 'Failed to delete account' });
    }
  }
}
