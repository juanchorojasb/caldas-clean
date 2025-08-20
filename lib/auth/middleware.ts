import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient, UserRole } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

export interface AuthenticatedRequest extends NextApiRequest {
  user?: {
    id: string;
    email: string;
    role: UserRole;
    isActive: boolean;
  };
}

export function verifyToken(token: string) {
  try {
    const secret = process.env.NEXTAUTH_SECRET || 'fallback-secret';
    return jwt.verify(token, secret) as any;
  } catch (error) {
    return null;
  }
}

export function withAuth(handler: (req: AuthenticatedRequest, res: NextApiResponse) => Promise<void>) {
  return async (req: AuthenticatedRequest, res: NextApiResponse) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Token de acceso requerido' });
      }

      const token = authHeader.substring(7);
      const decoded = verifyToken(token);

      if (!decoded) {
        return res.status(401).json({ error: 'Token inválido o expirado' });
      }

      const user = await prisma.user.findUnique({
        where: { 
          id: decoded.userId,
          deletedAt: null 
        },
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true,
          status: true
        }
      });

      if (!user) {
        return res.status(401).json({ error: 'Usuario no encontrado' });
      }

      if (!user.isActive || user.status !== 'ACTIVE') {
        return res.status(401).json({ error: 'Usuario inactivo o suspendido' });
      }

      req.user = user;

      await prisma.user.update({
        where: { id: user.id },
        data: { lastLogin: new Date() }
      });

      return handler(req, res);

    } catch (error) {
      console.error('Auth middleware error:', error);
      return res.status(500).json({ error: 'Error de autenticación' });
    }
  };
}

export function withRole(allowedRoles: UserRole[]) {
  return function(handler: (req: AuthenticatedRequest, res: NextApiResponse) => Promise<void>) {
    return withAuth(async (req: AuthenticatedRequest, res: NextApiResponse) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Usuario no autenticado' });
      }

      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ 
          error: 'No tienes permisos para realizar esta acción',
          required: allowedRoles,
          current: req.user.role
        });
      }

      return handler(req, res);
    });
  };
}

export const withAdminRole = withRole(['ADMIN']);
export const withInstructorRole = withRole(['ADMIN', 'INSTRUCTOR']);
