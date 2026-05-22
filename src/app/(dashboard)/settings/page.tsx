import { createClient } from '@/lib/supabase/server'
import { AccountsTable } from '@/components/settings/AccountsTable'
import { PipelineStatus } from '@/components/settings/PipelineStatus'
import type { TikTokAccount, PipelineRun } from '@/types/database'

export default async function SettingsPage() {
  const supabase = createClient()

  const [{ data: accounts }, { data: lastRun }] = await Promise.all([
    supabase
      .from('tiktok_accounts')
      .select('id, username, is_active, created_at')
      .order('created_at', { ascending: true }),
    supabase
      .from('pipeline_runs')
      .select('*')
      .order('started_at', { ascending: false })
      .limit(1)
      .single(),
  ])

  return (
    <div className="space-y-8">
      <h1 className="font-display font-bold text-2xl text-foreground">Settings</h1>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Data Pipeline</h2>
        <PipelineStatus lastRun={(lastRun as PipelineRun) ?? null} />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">TikTok Accounts</h2>
        <AccountsTable accounts={(accounts ?? []) as TikTokAccount[]} />
      </section>
    </div>
  )
}
