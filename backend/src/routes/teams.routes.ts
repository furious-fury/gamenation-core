import { Router, Response, NextFunction } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../@types/AuthRequest";

const router = Router();

// Protect all team routes
router.use(requireAuth);

// Get all teams
router.get("/", async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const teams = await prisma.team.findMany({
        select: {
          id: true,
          name: true,
          // Remove members include since it's not in the schema
        },
      });
      res.json(teams);
    } catch (error) {
      console.error("Failed to fetch teams:", error);
      next(error);
    }
  });
  
  // Create a new team
  router.post("/", async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name } = req.body;
      
      if (!req.user) {
        res.status(401).json({ message: "Not authenticated" });
        return;
      }
  
      const team = await prisma.team.create({
        data: {
          name,
          // Remove members connection since it's not in the schema
        },
        select: {
          id: true,
          name: true,
          // Only select fields that exist in the Team model
        },
      });
  
      res.status(201).json(team);
    } catch (error) {
      console.error("Failed to create team:", error);
      next(error);
    }
  });

export default router;
