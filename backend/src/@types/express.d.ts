// src/types/express.d.ts
import { User } from '@prisma/client';
import { JwtPayload } from './JwtPayload';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        username: string;
        role: string;
      };
    }
  }
}

// This export is needed to make this file a module
export {};