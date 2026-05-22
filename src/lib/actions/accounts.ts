'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const AddAccountSchema = z.object({
  username: z
    .string()
    .min(1, 'Username is required')
    .max(50, 'Username must be 50 characters or less')
    .regex(/^[a-zA-Z0-9._]+$/, 'Invalid username — only letters, numbers, periods, and underscores allowed'),
})

export async function addAccount(formData: FormData): Promise<{ success?: boolean; error?: string }> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const parsed = AddAccountSchema.safeParse({
    username: formData.get('username'),
  })

  if (!parsed.success) {
    return {
      error: parsed.error.flatten().fieldErrors.username?.[0] ?? 'Invalid username',
    }
  }

  const { error } = await supabase
    .from('tiktok_accounts')
    .insert({ username: parsed.data.username, is_active: true })

  if (error) return { error: error.message }

  revalidatePath('/settings')
  return { success: true }
}

export async function toggleAccount(id: string, is_active: boolean): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  await supabase
    .from('tiktok_accounts')
    .update({ is_active })
    .eq('id', id)

  revalidatePath('/settings')
}

export async function deleteAccount(id: string): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  await supabase
    .from('tiktok_accounts')
    .delete()
    .eq('id', id)

  revalidatePath('/settings')
}
