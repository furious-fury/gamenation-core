import { Router } from 'express';
import { z } from 'zod';
import { PlayerController } from '../controllers/player.controller';
import { requireAuth } from '../middlewares/requireAuth';
import { validate } from '../middlewares/validate.middleware';
import { Role } from '@prisma/client';

const router = Router();

// Validation schemas
const paginationSchema = z.object({
  limit: z.string().regex(/^\d+$/).transform(Number).optional().default('10'),
  offset: z.string().regex(/^\d+$/).transform(Number).optional().default('0'),
});

const achievementsQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  ...paginationSchema.shape,
});

// Player update schema
const playerUpdateSchema = z.object({
  displayName: z.string().min(2).max(30).optional(),
  bio: z.string().max(500).optional(),
  avatar: z.string().url('Invalid avatar URL').optional(),
  socials: z.object({
    twitter: z.string().url('Invalid Twitter URL').optional().or(z.literal('')),
    twitch: z.string().url('Invalid Twitch URL').optional().or(z.literal('')),
    youtube: z.string().url('Invalid YouTube URL').optional().or(z.literal('')),
    discord: z.string().optional(),
  }).optional(),
  // Admin only fields
  role: z.nativeEnum(Role).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED', 'BANNED']).optional(),
  fullName: z.string().optional(),
}).refine(
  (data) => {
    // Only allow role/status updates if the user is an admin
    const adminFields = ['role', 'status', 'fullName'];
    const hasAdminFields = Object.keys(data).some(key => adminFields.includes(key));
    return !hasAdminFields || data.role === Role.ADMIN;
  },
  {
    message: 'You do not have permission to update admin fields',
    path: ['role', 'status', 'fullName'],
  }
);

// Get current user's profile (authenticated)
router.get('/me', requireAuth, PlayerController.getMyProfile);

// Update current user's profile
router.patch(
  '/me',
  requireAuth,
  validate(playerUpdateSchema),
  PlayerController.updateMyProfile
);

// Update any user's profile (admin only)
router.patch(
  '/:id',
  requireAuth,
  validate(playerUpdateSchema),
  PlayerController.updatePlayerProfile
);

// Get a player's public profile by username
router.get('/:username', PlayerController.getPlayerProfile);

// Get a player's stats for a specific game
router.get('/:username/stats/:gameId', PlayerController.getPlayerGameStats);

// Get a player's achievements with optional filtering
router.get(
  '/:username/achievements',
  validate(achievementsQuerySchema),
  PlayerController.getPlayerAchievements
);

// Get a player's recent activity
router.get(
  '/:username/activity',
  validate(paginationSchema),
  PlayerController.getPlayerActivity
);

// Delete user account (self or admin)
router.delete(
  '/:userId',
  requireAuth,
  PlayerController.deleteUserAccount
);

export default router;
