import { sql, handleError } from '../_lib/db';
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
    const { email, loginPassword, encryptedVault, vaultSalt } = await req.json();

    if (!email || !loginPassword || !encryptedVault || !vaultSalt) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    // Check if user already exists
    const { rows: existingUsers } = await sql`SELECT 1 FROM users WHERE email = ${email}`;
    if (existingUsers.length > 0) {
      return NextResponse.json({ success: false, message: 'Email đã tồn tại.' }, { status: 409 });
    }

    // Hash the login password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(loginPassword, saltRounds);

    // Insert new user into the database
    await sql`
      INSERT INTO users (email, password_hash, vault_salt, encrypted_vault)
      VALUES (${email}, ${passwordHash}, ${vaultSalt}, ${encryptedVault})
    `;

    return NextResponse.json({ success: true, message: 'Đăng ký thành công!' }, { status: 201 });

  } catch (error) {
    return handleError(error, 'Error registering user', 500);
  }
}
