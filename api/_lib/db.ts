import { sql } from '@vercel/postgres';
import { NextResponse } from 'next/server';

export { sql };

export function handleError(error: unknown, message: string, status: number) {
  console.error(message, error);
  return NextResponse.json({ success: false, message }, { status });
}
