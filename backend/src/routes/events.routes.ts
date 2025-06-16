import { Router, Request, Response, NextFunction } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../@types/AuthRequest";

const router = Router();

// Get all events
router.get("/", requireAuth, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await prisma.event.findMany({
        select: {
          id: true,
          name: true,
          description: true,
          startDate: true,
          endDate: true,
          location: true,
          // Remove user include since it's not in the schema
        },
        orderBy: { createdAt: 'desc' },
      });
      res.json(events);
    } catch (error) {
      console.error("Failed to fetch events:", error);
      next(error);
    }
  });
  
  // Create a new event
// Update the POST /events route to include the userId
router.post("/", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, description, startDate, endDate, location } = req.body;
      
      if (!req.user) {
        res.status(401).json({ message: "Not authenticated" });
        return;
      }
  
      const event = await prisma.event.create({
        data: {
          name,
          description,
          startDate: new Date(startDate),
          endDate: endDate ? new Date(endDate) : null,
          location,
          userId: req.user.id, // Add this line to connect the event to the current user
        },
        select: {
          id: true,
          name: true,
          description: true,
          startDate: true,
          endDate: true,
          location: true,
          userId: true, // Include userId in the response if needed
          user: {       // Optionally include user details in the response
            select: {
              id: true,
              username: true,
              email: true
            }
          }
        },
      });
  
      res.status(201).json(event);
    } catch (error) {
      next(error);
    }
  });

// Get event by ID
router.get("/:id", requireAuth, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const event = await prisma.event.findUnique({
        where: { id },
        include: {
          user: {
            select: { id: true, username: true, email: true },
          },
        },
      });
  
      if (!event) {
        res.status(404).json({ message: "Event not found" });
        return; // Add return here to exit the function
      }
  
      res.json(event);
    } catch (error) {
      console.error("Failed to fetch event:", error);
      next(error);
    }
  });

export default router;


