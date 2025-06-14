import { Router } from 'express';
import {
  submitAchievement,
  getAchievement,
  listAllAchievements,
} from '../controllers/achievements.controller';

const router = Router();

router.post('/submit', submitAchievement);
router.get('/', listAllAchievements);
router.get('/:id', getAchievement);

export default router;
