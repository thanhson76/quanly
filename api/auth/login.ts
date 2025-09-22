import { sql, handleError } from '../_lib/db';
import { generateToken } from '../_lib/auth';
import bcrypt from 'bcrypt';
import { NextRequest, NextResponse } from 'next/server';

export const config = {
  runtime: 'edge',
};

export default async function handler(req: NextRequest) {
  if (req.method !== 'POST') {
    return NextResponse.json({ message: 'Method not allowed' }, { status: 405 });
  }

  try {
    const { email, loginPassword } = await req.json();

    if (!email || !loginPassword) {
      return NextResponse.json({ message: 'Email and password are required' }, { status: 400 });
    }

    const { rows } = await sql`SELECT email, password_hash, vault_salt FROM users WHERE email = ${email}`;
    const user = rows[0];

    if (!user) {
      return NextResponse.json({ success: false, message: 'Email hoặc mật khẩu không đúng.' }, { status: 401 });
    }
    
    const isPasswordValid = await bcrypt.compare(loginPassword, user.password_hash);

    if (!isPasswordValid) {
      return NextResponse.json({ success: false, message: 'Email hoặc mật khẩu không đúng.' }, { status: 401 });
    }

    const token = generateToken({ email: user.email });

    return NextResponse.json({
      success: true,
      message: 'Đăng nhập thành công!',
      token,
      vaultSalt: user.vault_salt,
      user: { email: user.email }
    });

  } catch (error) {
    return handleError(error, 'Error logging in', 500);
  }
}
