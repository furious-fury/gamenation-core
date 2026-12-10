// src/routes/soft-achievement.routes.ts
import { Router, Response, NextFunction } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { requireVerifiedEmail } from "../middlewares/requireVerifiedEmail";
import { isAdminRole } from "../utils/roles";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../@types/AuthRequest";

const router = Router();

// Protect all soft achievement routes
router.use(requireAuth);

// Get all nominations (viewable by all authenticated users)
router.get("/nominations", async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const nominations = await prisma.softNomination.findMany({
      include: {
        user: {
          select: { id: true, username: true, email: true }
        },
        softAchievement: true,
        _count: {
          select: { votes: true }
        }
      },
      orderBy: { createdAt: 'desc' },
    });
    
    res.json(nominations || []);
  } catch (error) {
    next(error);
  }
});

// Create a new nomination (requires a verified email)
router.post("/nominations", requireVerifiedEmail, async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { softAchievementId, userId } = req.body;
    
    if (!softAchievementId || !userId) {
      res.status(400).json({ message: "softAchievementId and userId are required" });
      return;
    }

    // Check if soft achievement exists
    const softAchievement = await prisma.softAchievement.findUnique({
      where: { id: softAchievementId }
    });

    if (!softAchievement) {
      res.status(404).json({ message: "Soft achievement not found" });
      return;
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    // Check if nomination already exists
    const existingNomination = await prisma.softNomination.findFirst({
      where: {
        softAchievementId,
        userId
      }
    });

    if (existingNomination) {
      res.status(400).json({ message: "This user is already nominated for this soft achievement" });
      return;
    }

    const nomination = await prisma.softNomination.create({
      data: {
        title: `Nomination for ${softAchievement.title}`,
        softAchievement: {
          connect: { id: softAchievementId }
        },
        user: {
          connect: { id: userId }
        }
      },
      include: {
        user: {
          select: { id: true, username: true, email: true }
        },
        softAchievement: true,
        _count: {
          select: { votes: true }
        }
      }
    });

    res.status(201).json(nomination);
  } catch (error) {
    next(error);
  }
});

// Get a single soft nomination by ID
router.get("/nominations/:id", async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const softNomination = await prisma.softNomination.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, username: true, email: true }
        },
        softAchievement: true,
        _count: {
          select: { votes: true }
        }
      }
    });

    if (!softNomination) {
      res.status(404).json({ message: "Soft nomination not found" });
      return;
    }

    res.json(softNomination);
  } catch (error) {
    next(error);
  }
});

// Get all soft achievements
router.get("/", async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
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
    next(error);
  }
});

// Create a new soft achievement
router.post("/", async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Check if user is admin/moderator
    if (!isAdminRole(req.user?.role) && req.user?.role !== 'MODERATOR') {
      res.status(403).json({ message: "Only admins and moderators can create nominations" });
      return;
    }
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
    next(error);
  }
});

// Get a single soft achievement by ID
router.get("/:id", async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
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
    next(error);
  }
});

export default router;