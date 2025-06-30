import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { GameInput } from '../validators/game.schema';

export const gameController = {
  // Add a new game (Admin only)
  async createGame(req: Request, res: Response) {
    try {
      const gameData: GameInput = req.body;
      
      // Check if game with same slug already exists
      const existingGame = await prisma.game.findUnique({
        where: { slug: gameData.slug },
      });

      if (existingGame) {
        return res.status(400).json({ message: 'Game with this slug already exists' });
      }

      // Create the game with required fields
      const game = await prisma.game.create({
        data: {
          title: gameData.title,
          slug: gameData.slug,
          description: gameData.description,
          bannerImageUrl: gameData.bannerImageUrl || '', // Provide default empty string if undefined
          iconUrl: gameData.iconUrl || '', // Provide default empty string if undefined
          genre: gameData.genre,
          platform: gameData.platform,
          developer: gameData.developer,
          publisher: gameData.publisher,
          releaseYear: gameData.releaseYear,
          isActive: gameData.isActive ?? true,
        },
      });

      res.status(201).json({
        message: 'Game created successfully',
        data: game,
      });
    } catch (error) {
      console.error('Error creating game:', error);
      res.status(500).json({ message: 'Failed to create game', error: (error as Error).message });
    }
  },

  // Get all games (Public)
  async getAllGames(req: Request, res: Response) {
    try {
      const { isActive } = req.query;
      
      const whereClause: { isActive?: boolean } = {};
      
      // Filter by active status if provided
      if (isActive === 'true' || isActive === 'false') {
        whereClause.isActive = isActive === 'true';
      }
      
      const games = await prisma.game.findMany({
        where: whereClause,
        orderBy: { title: 'asc' },
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          bannerImageUrl: true,
          iconUrl: true,
          genre: true,
          platform: true,
          developer: true,
          publisher: true,
          releaseYear: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: {
              achievements: true,
              events: true,
            },
          },
        },
      });

      res.json({
        message: 'Games retrieved successfully',
        data: games,
      });
    } catch (error) {
      console.error('Error fetching games:', error);
      res.status(500).json({ message: 'Failed to fetch games', error: (error as Error).message });
    }
  },

  // Update a game (Admin only)
  async updateGame(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const gameData: Partial<GameInput> = req.body;

      // Check if game exists
      const existingGame = await prisma.game.findUnique({
        where: { id },
      });

      if (!existingGame) {
        return res.status(404).json({ message: 'Game not found' });
      }

      // If slug is being updated, check for conflicts
      if (gameData.slug && gameData.slug !== existingGame.slug) {
        const slugInUse = await prisma.game.findUnique({
          where: { slug: gameData.slug },
        });

        if (slugInUse) {
          return res.status(400).json({ message: 'Slug is already in use' });
        }
      }

      // Update the game
      const updatedGame = await prisma.game.update({
        where: { id },
        data: {
          ...gameData,
          // Only include fields that are being updated
          ...(gameData.title && { title: gameData.title }),
          ...(gameData.slug && { slug: gameData.slug }),
          ...(gameData.description && { description: gameData.description }),
          ...(gameData.bannerImageUrl !== undefined && { bannerImageUrl: gameData.bannerImageUrl }),
          ...(gameData.iconUrl !== undefined && { iconUrl: gameData.iconUrl }),
          ...(gameData.genre !== undefined && { genre: gameData.genre }),
          ...(gameData.platform !== undefined && { platform: gameData.platform }),
          ...(gameData.developer !== undefined && { developer: gameData.developer }),
          ...(gameData.publisher !== undefined && { publisher: gameData.publisher }),
          ...(gameData.releaseYear !== undefined && { releaseYear: gameData.releaseYear }),
          ...(gameData.isActive !== undefined && { isActive: gameData.isActive }),
        },
      });

      res.json({
        message: 'Game updated successfully',
        data: updatedGame,
      });
    } catch (error) {
      console.error('Error updating game:', error);
      res.status(500).json({ message: 'Failed to update game', error: (error as Error).message });
    }
  },

  // Delete a game (Admin only)
  async deleteGame(req: Request, res: Response) {
    try {
      const { id } = req.params;

      // Check if game exists
      const existingGame = await prisma.game.findUnique({
        where: { id },
      });

      if (!existingGame) {
        return res.status(404).json({ message: 'Game not found' });
      }

      // Check if game has associated achievements
      const gameWithAchievements = await prisma.game.findUnique({
        where: { id },
        include: {
          _count: {
            select: { achievements: true },
          },
        },
      });

      if (!gameWithAchievements) {
        return res.status(404).json({ message: 'Game not found' });
      }

      const achievementsCount = gameWithAchievements._count?.achievements || 0;
      
      if (achievementsCount > 0) {
        return res.status(400).json({ 
          message: 'Cannot delete game with associated achievements',
          achievementsCount,
        });
      }

      // Delete the game
      await prisma.game.delete({
        where: { id },
      });

      res.json({
        message: 'Game deleted successfully',
      });
    } catch (error) {
      console.error('Error deleting game:', error);
      res.status(500).json({ message: 'Failed to delete game', error: (error as Error).message });
    }
  },
};
