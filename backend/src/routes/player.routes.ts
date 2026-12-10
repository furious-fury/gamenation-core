import { Router } from 'express';
import { z } from 'zod';
import { PlayerController } from '../controllers/player.controller';
import { requireAuth } from '../middlewares/requireAuth';
import { requireStrictAdmin } from '../middlewares/admin.middleware';
import { validate } from '../middlewares/validate.middleware';
import { playerUpdateSchema } from '../validators/player.validator';

const router = Router();

// Query string schemas. Values stay strings; the controllers parse them.
const paginationSchema = z.object({
  limit: z.string().regex(/^\d+$/).optional().default('10'),
  offset: z.string().regex(/^\d+$/).optional().default('0'),
});

const achievementsQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  ...paginationSchema.shape,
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
  validate(achievementsQuerySchema, 'query'),
  PlayerController.getPlayerAchievements
);

// Get a player's recent activity (audit log: owner or admin only)
router.get(
  '/:username/activity',
  requireAuth,
  validate(paginationSchema, 'query'),
  PlayerController.getPlayerActivity
);

// Delete user account (self or admin)
router.delete(
  '/:userId',
  requireAuth,
  PlayerController.deleteUserAccount
);

export default router;
