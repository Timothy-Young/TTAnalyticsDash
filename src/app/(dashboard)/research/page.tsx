import { createClient } from '@/lib/supabase/server'
import { ResearchView } from '@/components/research/ResearchView'
import type { Product, CompetitorVideo } from '@/types/database'

export default async function ResearchPage() {
  const supabase = createClient()

  const [{ data: products }, { data: competitorVideos }] = await Promise.all([
    supabase.from('products').select('*').eq('is_active', true).order('name'),
    supabase.from('competitor_videos').select('*').order('views', { ascending: false }).limit(200),
  ])

  return (
    <ResearchView
      products={(products ?? []) as Product[]}
      competitorVideos={(competitorVideos ?? []) as CompetitorVideo[]}
    />
  )
}
