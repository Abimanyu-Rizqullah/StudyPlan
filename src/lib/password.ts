/**
 * Hash kata sandi sederhana untuk penyimpanan lokal (offline-first).
 *
 * Catatan: ini BUKAN pengganti hashing sisi server (bcrypt/argon2). Tujuannya
 * hanya memastikan tidak pernah menyimpan kata sandi plaintext di IndexedDB,
 * sesuai catatan Fase 1 plan ("simpan hanya flag sesi/hash sederhana").
 */
const encoder = new TextEncoder()

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = encoder.encode(`${salt.trim().toLowerCase()}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export async function verifyPassword(
  password: string,
  salt: string,
  expectedHash?: string,
): Promise<boolean> {
  if (!expectedHash) return false
  return (await hashPassword(password, salt)) === expectedHash
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}
