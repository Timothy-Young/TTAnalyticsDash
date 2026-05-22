import { createClient } from '@/lib/supabase/server'
import { ChannelView } from '@/components/channel/ChannelView'
import type { TikTokAccount, Video } from '@/types/database'

export default async function ChannelPage() {
  const supabase = createClient()

  const [{ data: accounts }, { data: videos }] = await Promise.all([
    supabase.from('tiktok_accounts').select('*').eq('is_active', true).order('created_at'),
    supabase.from('videos').select('*').order('posted_at', { ascending: false }).limit(200),
  ])

  return (
    <ChannelView
      accounts={(accounts ?? []) as TikTokAccount[]}
      videos={(videos ?? []) as Video[]}
    />
  )
}
