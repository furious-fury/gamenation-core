import { Router } from 'express';
import { gameController } from '../controllers/game.controller';
import { requireStrictAdmin } from '../middlewares/admin.middleware';
import { validate } from '../middlewares/validate.middleware';
import { gameSchema } from '../validators/game.schema';
import { requireAuth } from '../middlewares/requireAuth';

const router = Router();

// Public route - Get all games
router.get('/', gameController.getAllGames);

// Protected routes - Require authentication and admin role
router.use(requireAuth);

// Create a new game (Admin only)
router.post(
  '/',
  requireStrictAdmin,
  validate(gameSchema),
  gameController.createGame
);

// Update a game (Admin only)
router.put(
  '/:id',
  requireStrictAdmin,
  validate(gameSchema.partial()),
  gameController.updateGame
);

// Delete a game (Admin only)
router.delete(
  '/:id',
  requireStrictAdmin,
  gameController.deleteGame
);

export const gameRoutes = router;
