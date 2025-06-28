import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { createCategorySchema, updateCategorySchema } from '../validators/category.validator';

// Get all categories (public)
export const getAllCategories = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await prisma.achievementCategory.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(categories);
  } catch (error) {
    next(error);
  }
};

// Create category (admin)
export const createCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = createCategorySchema.parse(req.body);
    const category = await prisma.achievementCategory.create({
      data
    });
    res.status(201).json(category);
  } catch (error) {
    next(error);
  }
};

// Update category (admin)
export const updateCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const data = updateCategorySchema.parse(req.body);
    
    const category = await prisma.achievementCategory.update({
      where: { id },
      data
    });
    
    res.json(category);
  } catch (error) {
    next(error);
  }
};

// Delete category (admin)
export const deleteCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    
    // Check if category is in use
    const achievementsCount = await prisma.achievement.count({
      where: { categoryId: id }
    });
    
    if (achievementsCount > 0) {
      return res.status(400).json({
        error: 'Cannot delete category with associated achievements'
      });
    }
    
    await prisma.achievementCategory.delete({
      where: { id }
    });
    
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
