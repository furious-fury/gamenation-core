import { Request } from "express";


// Extend Express Request type to include user
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    fullName: string;
    role: string;
  };
}