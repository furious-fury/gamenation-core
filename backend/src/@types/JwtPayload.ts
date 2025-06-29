import { Role } from '@prisma/client';

export interface JwtPayload {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: Role;
  iat?: number;
  exp?: number;
}