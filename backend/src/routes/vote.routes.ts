// src/routes/vote.routes.ts
import { Router, Request, Response, RequestHandler, NextFunction } from 'express';
import { castVote, getVoteCount } from '../services/vote.service';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

// Apply auth middleware to all routes in this router
router.use(authenticate as RequestHandler);

interface VoteRequest {
  nominationId: string;
}

// Cast a vote for a nomination
router.post('/cast', (async (req: Request, res: Response, next: NextFunction) => {
  const { nominationId } = req.body as VoteRequest;
  const userId = (req as any).userId; // From auth middleware

  if (!nominationId) {
    return res.status(400).json({ error: 'nominationId is required.' });
  }

  try {
    const vote = await castVote({ userId, nominationId });
    const voteCount = await getVoteCount(nominationId);
    
    return res.status(201).json({ 
      message: 'Vote cast successfully.', 
      vote,
      voteCount
    });
  } catch (error: any) {
    next(error);
  }
}) as RequestHandler);

// Get vote count for a nomination
router.get('/votes/count/:nominationId', (async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { nominationId } = req.params as { nominationId: string };
    const count = await getVoteCount(nominationId);
    return res.json({ count });
  } catch (error: any) {
    next(error);
  }
}) as RequestHandler);

// Error handling middleware
router.use((error: any, req: Request, res: Response, next: NextFunction) => {
  console.error(error);
  res.status(400).json({ 
    error: error.message || 'Something went wrong',
    details: process.env.NODE_ENV === 'development' ? error.stack : undefined
  });
});

export default router;