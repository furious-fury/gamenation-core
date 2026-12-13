import { Request, Response, NextFunction } from "express";
import { achievementSchema } from "../validators/achievement.validator";
import {
  createAchievement,
  getAchievementById,
  listAchievements,
} from "../services/achievement.service";

export async function submitAchievement(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = achievementSchema.parse(req.body);
    // requireAuth guards this route, so req.user is set. The submitter is
    // always the signed-in player, never a field in the body.
    const achievement = await createAchievement({ ...parsed, userId: req.user!.id });
    res.status(201).json(achievement);
  } catch (err) {
    next(err);
  }
}

export async function getAchievement(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const achievement = await getAchievementById(id);
    if (!achievement) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(achievement);
  } catch (err) {
    next(err);
  }
}

export async function listAllAchievements(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { game, categoryId, userId, status } = req.query;

    // This route is public (optionalAuth). Anonymous callers may only see
    // APPROVED achievements; status filtering is limited to authenticated users
    // (the service defaults to APPROVED when statusFilter is undefined).
    let statusFilter: 'APPROVED' | 'PENDING' | 'REJECTED' | undefined;
    if (req.user && (status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED')) {
      statusFilter = status;
    }

    const achievements = await listAchievements({
      game: game as string,
      categoryId: categoryId as string,
      userId: userId as string,
      status: statusFilter
    });
    
    res.json(achievements);
  } catch (err) {
    next(err);
  }
}
