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
    const achievement = await createAchievement(parsed);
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
    const achievements = await listAchievements();
    res.json(achievements);
  } catch (err) {
    next(err);
  }
}
