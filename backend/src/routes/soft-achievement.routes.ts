// src/routes/soft-achievement.routes.ts
import { Router, Response, NextFunction } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../types/AuthRequest";

const router = Router();

// Get all soft achievements
router.get("/", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const softAchievements = await prisma.softAchievement.findMany({
      include: {
        User: { 
          select: { id: true, username: true, email: true },
        },
        achievement: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(softAchievements);
  } catch (error) {
    console.error("Failed to fetch soft achievements:", error);
    next(error);
  }
});

// Create a new soft achievement
router.post("/", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { achievementId, title, description, startAt, endAt } = req.body;
      
      if (!req.user) {
        res.status(401).json({ message: "Not authenticated" });
        return;
      }
  
      const softAchievement = await prisma.softAchievement.create({
        data: {
          title,
          description,
          startAt: new Date(startAt),
          endAt: new Date(endAt),
          User: {
            connect: { id: req.user.id }
          },
          ...(achievementId && {
            achievement: {
              connect: { id: achievementId }
            }
          })
        },
        include: {
          User: {
            select: { id: true, username: true, email: true },
          },
          achievement: true,
        },
      });
  
      res.status(201).json(softAchievement);
    } catch (error) {
      console.error("Failed to create soft achievement:", error);
      next(error);
    }
  });

// Get a single soft achievement by ID
router.get("/:id", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const softAchievement = await prisma.softAchievement.findUnique({
      where: { id },
      include: {
        User: {
          select: { id: true, username: true, email: true },
        },
        achievement: true,
      },
    });

    if (!softAchievement) {
      res.status(404).json({ message: "Soft achievement not found" });
      return;
    }

    res.json(softAchievement);
  } catch (error) {
    console.error("Failed to fetch soft achievement:", error);
    next(error);
  }
});

export default router;