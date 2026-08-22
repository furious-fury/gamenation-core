import { Router } from 'express';
import { requireAuth } from '../middlewares/requireAuth';
import { requireVerifiedEmail } from '../middlewares/requireVerifiedEmail';
import {
  submitAchievement,
  getAchievement,
  listAllAchievements,
} from '../controllers/achievements.controller';

const router = Router();

// Reads are public (see optionalAuth mount in app.ts); submitting requires an
// authenticated, email-verified user.
router.post('/submit', requireAuth, requireVerifiedEmail, submitAchievement);
router.get('/', listAllAchievements);
router.get('/:id', getAchievement);

export default router;
