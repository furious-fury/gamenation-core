// backend/src/routes/index.ts
import { Router } from 'express';
import achievementRoutes from './achievements.routes';

const router = Router();

router.use('/achievements', achievementRoutes);

export default router;
