import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token?: string;
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
  error?: string;
}

export async function authenticateUser(credentials: LoginCredentials): Promise<LoginResponse> {
  try {
    const { email, password } = credentials;

    const user = await prisma.user.findUnique({
      where: { 
        email: email.toLowerCase(),
        deletedAt: null 
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        isActive: true,
        password: true,
        loginAttempts: true
      }
    });

    if (!user) {
      return {
        success: false,
        error: 'Credenciales inválidas'
      };
    }

    if (!user.isActive || user.status !== 'ACTIVE') {
      return {
        success: false,
        error: 'Usuario inactivo o suspendido'
      };
    }

    if (!user.password) {
      return {
        success: false,
        error: 'Usuario debe autenticarse con Clerk'
      };
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      await prisma.user.update({
        where: { id: user.id },
        data: { 
          loginAttempts: user.loginAttempts + 1 
        }
      });

      return {
        success: false,
        error: 'Credenciales inválidas'
      };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { 
        loginAttempts: 0,
        lastLogin: new Date()
      }
    });

    const secret = process.env.NEXTAUTH_SECRET || 'fallback-secret';
    const token = jwt.sign(
      { 
        userId: user.id,
        email: user.email,
        role: user.role
      },
      secret,
      { expiresIn: '7d' }
    );

    return {
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      }
    };

  } catch (error) {
    console.error('Authentication error:', error);
    return {
      success: false,
      error: 'Error interno del servidor'
    };
  }
}

export async function createUserWithPassword(userData: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role?: string;
}) {
  try {
    const { firstName, lastName, email, password, role = 'STUDENT' } = userData;

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      throw new Error('Ya existe un usuario con este email');
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email: email.toLowerCase(),
        password: hashedPassword,
        role: role as any,
        status: 'ACTIVE',
        isActive: true,
        clerkId: `manual_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        emailVerified: new Date()
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true
      }
    });

    return { success: true, user: newUser };

  } catch (error: any) {
    console.error('Error creating user:', error);
    return { 
      success: false, 
      error: error.message || 'Error creando usuario' 
    };
  }
}
