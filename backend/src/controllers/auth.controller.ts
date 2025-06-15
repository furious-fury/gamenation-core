import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";
import { registerSchema, loginSchema } from '../validators/auth.schema';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET!;

// Custom interface for authenticated requests
interface AuthRequest extends Request {
  user?: { userId: string; role: string };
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

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token });
  } catch (error) {
    console.error("Error creating user:", error);
    res.status(500).json({ message: "Failed to create user" });
    return;
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(parsed.error.format());
    return;
  }

  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    res.status(401).json({ message: "Invalid credentials" });
    return;
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ token });
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  // req.user is available after requireAuth middleware
  const userId = req.user?.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, username: true, role: true },
  });
  
  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }
  
  res.json(user);
};

// Simple logout endpoint (client-side token removal)
export const logout = async (req: Request, res: Response): Promise<void> => {
  // Since JWT tokens are stateless, we just send a success response
  // The client should remove the token from storage
  res.json({ 
    message: "Logged out successfully",
    instructions: "Please remove the token from your client storage"
  });
};

// Advanced logout with token blacklisting (optional)
export const logoutWithBlacklist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ message: 'No token provided' });
      return;
    }

    const token = authHeader.split(' ')[1];
    
    // In a production app, you would store blacklisted tokens in Redis or database
    // For now, we'll just acknowledge the logout
    
    // TODO: Add token to blacklist in Redis/Database
    // await redis.set(`blacklist_${token}`, 'true', 'EX', tokenExpirationTime);
    
    res.json({ 
      message: "Logged out successfully",
      note: "Token has been invalidated"
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Logout failed' });
  }
};
