import { createClient } from '@/lib/supabase/server'
import { AccountsTable } from '@/components/settings/AccountsTable'
import { TikTokAccount } from '@/types/database'

export default async function SettingsPage() {
  const supabase = createClient()
  const { data: accounts } = await supabase
    .from('tiktok_accounts')
    .select('id, username, is_active, created_at')
    .order('created_at', { ascending: true })

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      <section>
        <h2 className="text-lg font-semibold mb-4">TikTok Accounts</h2>
        <AccountsTable accounts={(accounts ?? []) as TikTokAccount[]} />
      </section>
    </div>
  )
}
