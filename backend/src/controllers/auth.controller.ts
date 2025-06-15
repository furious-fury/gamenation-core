import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";
import { registerSchema, loginSchema } from '../validators/auth.schema';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET!;

// Custom interface for authenticated requests
interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    role: string;
  };
}

export const register = async (req: Request, res: Response): Promise<void> => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.format());
    return;
  }

  const { email, password, username } = parsed.data;

  // Check for existing email
  const existingEmail = await prisma.user.findUnique({ where: { email } });
  if (existingEmail) {
    res.status(409).json({ message: "Email already exists" });
    return;
  }

  // Check for existing username
  const existingUsername = await prisma.user.findUnique({ where: { username } });
  if (existingUsername) {
    res.status(409).json({ message: "Username already exists" });
    return;
  }

  const hashed = await bcrypt.hash(password, 10);
  
  try {
    const user = await prisma.user.create({
      data: {
        email,
        username,
        password: hashed,
      },
    });

    const token = jwt.sign(
      { 
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role 
      }, 
      JWT_SECRET, 
      { expiresIn: "7d" }
    );
    
    res.status(201).json({ 
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role
      } 
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Registration failed' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.format());
    return;
  }

  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const token = jwt.sign(
      { 
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role 
      }, 
      JWT_SECRET, 
      { expiresIn: "7d" }
    );

    res.json({ 
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed' });
  }
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ message: 'Not authenticated' });
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        achievements: {
          where: { status: 'APPROVED' },
          select: {
            id: true,
            title: true,
            description: true,
            category: true,
            createdAt: true,
          },
        },
        softAchievements: {
          select: {
            id: true,
            title: true,
            description: true,
            createdAt: true,
          },
        },
      },
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json(user);
  } catch (error) {
    console.error('Error fetching user profile:', error);
    res.status(500).json({ message: 'Error fetching user profile' });
  }
};

// Simple logout endpoint (client-side token removal)
export const logout = async (req: Request, res: Response): Promise<void> => {
  // Client should remove the token from localStorage/sessionStorage
  res.json({ message: 'Logged out successfully' });
};

// Advanced logout with token blacklisting (optional)
export const logoutWithBlacklist = async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ message: 'Not authenticated' });
    return;
  }

  try {
    // Add token to blacklist (you need a blacklist table in your DB)
    // This is a simplified example
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      // In a real app, you would store this in a database
      // await prisma.blacklistedToken.create({
      //   data: { token, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
      // });
    }
    
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Logout failed' });
  }
};
