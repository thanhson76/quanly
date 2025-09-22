import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';

const secret = process.env.JWT_SECRET || 'default-secret-key-for-development';

export function generateToken(payload: object): string {
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

export function verifyToken(token: string): any {
  try {
    return jwt.verify(token, secret);
  } catch (error) {
    return null;
  }
}

export async function authenticate(req: NextRequest, callback: (decoded: any) => Promise<NextResponse>) {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ message: 'Authorization header is missing or invalid' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded) {
        return NextResponse.json({ message: 'Invalid or expired token' }, { status: 401 });
    }
    
    return await callback(decoded);
}
