export function supabaseProjectUrl() {
    const value = process.env.NEXT_PUBLIC_SUPABASE_URL
    // Accept a copied Data API URL as well as the project URL.
    return value?.trim().replace(/\/rest\/v1\/?$/, '') || ''
}
