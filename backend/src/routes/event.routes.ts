import { Router } from 'express';
import { getEvents, getEvent } from '../controllers/event.controller';
import { requireAuth } from '../middlewares/requireAuth';

const router = Router();

// Protect all event routes
router.use(requireAuth);

// Public event routes
router.get('/', getEvents);
router.get('/:id', getEvent);

export default router;
