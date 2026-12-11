export const bioUsernameError = 'Use 3–30 letters, numbers, underscores, or hyphens for the username.'

export function isBioUsername(value: unknown): value is string {
    return typeof value === 'string' && /^[a-z0-9_-]{3,30}$/i.test(value)
}
