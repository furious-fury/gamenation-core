import { Router } from 'express';
import { getEvents, getEvent } from '../controllers/event.controller';

const router = Router();

// Public event routes
router.get('/', getEvents);
router.get('/:id', getEvent);

export default router;
