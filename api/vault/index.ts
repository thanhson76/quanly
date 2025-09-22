import { sql, handleError } from '../_lib/db';
import { authenticate } from '../_lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export const config = {
  runtime: 'edge',
};

async function handleGet(req: NextRequest, decoded: any) {
  try {
    const { email } = decoded;
    const { rows } = await sql`SELECT encrypted_vault FROM users WHERE email = ${email}`;
    
    if (rows.length === 0) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ encryptedVault: rows[0].encrypted_vault });
  } catch (error) {
    return handleError(error, 'Failed to fetch vault', 500);
  }
}

async function handlePut(req: NextRequest, decoded: any) {
  try {
    const { email } = decoded;
    const { encryptedVault } = await req.json();

    if (!encryptedVault) {
      return NextResponse.json({ message: 'Encrypted vault data is required' }, { status: 400 });
    }

    await sql`
      UPDATE users
      SET encrypted_vault = ${encryptedVault}
      WHERE email = ${email}
    `;

    return NextResponse.json({ success: true, message: 'Vault updated successfully' });
  } catch (error) {
    return handleError(error, 'Failed to update vault', 500);
  }
}

export default async function handler(req: NextRequest) {
    return authenticate(req, async (decoded) => {
        if (req.method === 'GET') {
            return handleGet(req, decoded);
        }
        if (req.method === 'PUT') {
            return handlePut(req, decoded);
        }
        return NextResponse.json({ message: `Method ${req.method} Not Allowed` }, { status: 405 });
    });
}
