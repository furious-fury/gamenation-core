// src/controllers/soft-achievement.controller.ts
import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const getNominations = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const nominations = await prisma.softNomination.findMany({
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
        softAchievement: true,
        _count: {
          select: {
            votes: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(nominations);
  } catch (error) {
    console.error('Error fetching nominations:', error);
    next(error);
  }
};

export const getNominationById = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const nomination = await prisma.softNomination.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
        softAchievement: true,
        votes: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        },
      },
    });

    if (!nomination) {
      res.status(404).json({ message: 'Nomination not found' });
      return;
    }

    res.json(nomination);
  } catch (error) {
    console.error('Error fetching nomination:', error);
    next(error);
  }
};

export const deleteNomination = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    // Check if nomination exists
    const nomination = await prisma.softNomination.findUnique({
      where: { id },
    });

    if (!nomination) {
      res.status(404).json({ message: 'Nomination not found' });
      return;
    }

    // Delete the nomination
    await prisma.softNomination.delete({
      where: { id },
    });

    res.status(204).end();
  } catch (error) {
    console.error('Error deleting nomination:', error);
    next(error);
  }
};

export default {
  getNominations,
  getNominationById,
  deleteNomination,
};