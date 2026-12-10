import { Router } from 'express';
import { z } from 'zod';
import { PlayerController } from '../controllers/player.controller';
import { requireAuth } from '../middlewares/requireAuth';
import { requireStrictAdmin } from '../middlewares/admin.middleware';
import { validate } from '../middlewares/validate.middleware';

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
  // Admin-only fields: the controllers drop them for non-admins. There is no
  // role field: roles change only through PUT /admin/users/:id/role.
  status: z.enum(['ACTIVE', 'SUSPENDED', 'BANNED']).optional(),
  fullName: z.string().optional(),
});

// Get current user's profile (authenticated)
router.get('/me', requireAuth, PlayerController.getMyProfile);

// Update current user's profile
router.patch(
  '/me',
  requireAuth,
  validate(playerUpdateSchema),
  PlayerController.updateMyProfile
);

// Update any user's profile (admin only; requireStrictAdmin refreshes the role)
router.patch(
  '/:id',
  requireAuth,
  requireStrictAdmin,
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
