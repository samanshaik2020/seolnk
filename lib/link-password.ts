import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const deriveKey = promisify(scrypt)
const keyLength = 32

export function isLinkPassword(value: unknown): value is string {
    return typeof value === 'string' && value.length >= 4 && value.length <= 256
}

export async function hashLinkPassword(password: string) {
    const salt = randomBytes(16).toString('hex')
    const key = await deriveKey(password, salt, keyLength) as Buffer
    return `scrypt:${salt}:${key.toString('hex')}`
}

export async function verifyLinkPassword(password: string, hash: string) {
    if (typeof password !== 'string' || password.length === 0 || password.length > 256) return false
    // Preserve existing links created with SHA-256.
    if (/^[a-f0-9]{64}$/.test(hash)) {
        return timingSafeEqual(createHash('sha256').update(password).digest(), Buffer.from(hash, 'hex'))
    }

    const match = /^scrypt:([a-f0-9]{32}):([a-f0-9]{64})$/.exec(hash)
    if (!match) return false
    const key = await deriveKey(password, match[1], keyLength) as Buffer
    return timingSafeEqual(key, Buffer.from(match[2], 'hex'))
}
