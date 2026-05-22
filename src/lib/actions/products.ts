'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const ProductSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  tiktok_shop_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  commission_rate: z.coerce.number().min(0).max(100).optional().or(z.literal('')),
  notes: z.string().max(1000).optional().or(z.literal('')),
})

export async function addProduct(formData: FormData): Promise<{ success?: boolean; error?: string }> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const parsed = ProductSchema.safeParse({
    name: formData.get('name'),
    tiktok_shop_url: formData.get('tiktok_shop_url'),
    commission_rate: formData.get('commission_rate') || undefined,
    notes: formData.get('notes'),
  })

  if (!parsed.success) {
    const firstError = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0]
    return { error: firstError ?? 'Invalid input' }
  }

  const { error } = await supabase.from('products').insert({
    name: parsed.data.name,
    tiktok_shop_url: parsed.data.tiktok_shop_url || null,
    commission_rate: typeof parsed.data.commission_rate === 'number' ? parsed.data.commission_rate : null,
    notes: parsed.data.notes || null,
    is_active: true,
  })

  if (error) return { error: error.message }

  revalidatePath('/products')
  return { success: true }
}

export async function toggleProduct(id: string, is_active: boolean): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  await supabase.from('products').update({ is_active }).eq('id', id)
  revalidatePath('/products')
}

export async function deleteProduct(id: string): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  await supabase.from('products').delete().eq('id', id)
  revalidatePath('/products')
}
