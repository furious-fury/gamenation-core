// src/routes/soft-achievement.routes.ts
import { Router, Request, Response } from 'express';
import { getNominations, getNominationById } from '../controllers/soft-achievement.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/', (req: Request, res: Response) => {
    res.json({ message: "you have hit this test route" });
});

router.get('/nominations', getNominations);
router.get('/nominations/:id', getNominationById);

// Make sure to export the router
export default router;