import { Router } from 'express';
import { requireAuth } from '../middlewares/requireAuth';
import {
  submitAchievement,
  getAchievement,
  listAllAchievements,
} from '../controllers/achievements.controller';

const router = Router();

// Reads are public (see optionalAuth mount in app.ts); writes require auth.
router.post('/submit', requireAuth, submitAchievement);
router.get('/', listAllAchievements);
router.get('/:id', getAchievement);

export default router;
