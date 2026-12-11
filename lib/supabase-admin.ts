import { createClient } from '@supabase/supabase-js'
import { supabaseProjectUrl } from '@/lib/supabase-config'

const supabaseUrl = supabaseProjectUrl()
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
})
