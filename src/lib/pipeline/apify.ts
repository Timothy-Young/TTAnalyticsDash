import { ApifyClient } from 'apify-client'
import { createClient } from '@/lib/supabase/server'
import { ApifyVideoSchema, ApifyHashtagVideoSchema, apifyVideoToDb, apifyHashtagVideoToDb } from './schemas'
import type { StepLog } from '@/types/database'

const apify = new ApifyClient({ token: process.env.APIFY_API_TOKEN! })

function log(step: string, status: StepLog['status'], message: string): StepLog {
  return { step, status, message, timestamp: new Date().toISOString() }
}

export async function scrapeOwnVideos(): Promise<StepLog[]> {
  const logs: StepLog[] = []
  const supabase = createClient()

  const { data: accounts } = await supabase
    .from('tiktok_accounts')
    .select('id, username')
    .eq('is_active', true)

  if (!accounts?.length) {
    logs.push(log('scrape_own', 'success', 'No active accounts to scrape'))
    return logs
  }

  for (const account of accounts) {
    try {
      logs.push(log('scrape_own', 'running', `Scraping @${account.username}`))

      const run = await apify.actor('clockworks/tiktok-scraper').call({
        profiles: [account.username],
        resultsPerPage: 30,
        shouldDownloadVideos: false,
        shouldDownloadCovers: false,
      })

      const { items } = await apify.dataset(run.defaultDatasetId).listItems()

      let upserted = 0
      for (const item of items) {
        const parsed = ApifyVideoSchema.safeParse(item)
        if (!parsed.success) continue

        const row = apifyVideoToDb(parsed.data, account.id)
        const { error } = await supabase
          .from('videos')
          .upsert(row, { onConflict: 'tiktok_video_id' })

        if (!error) upserted++
      }

      logs.push(log('scrape_own', 'success', `@${account.username}: ${upserted}/${items.length} videos upserted`))
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      logs.push(log('scrape_own', 'error', `@${account.username}: ${msg}`))
    }
  }

  return logs
}

export async function scrapeCompetitorVideos(): Promise<StepLog[]> {
  const logs: StepLog[] = []
  const supabase = createClient()

  const { data: products } = await supabase
    .from('products')
    .select('id, name')
    .eq('is_active', true)

  if (!products?.length) {
    logs.push(log('scrape_competitors', 'success', 'No active products to research'))
    return logs
  }

  for (const product of products) {
    try {
      const hashtag = product.name.toLowerCase().replace(/[^a-z0-9]/g, '')
      logs.push(log('scrape_competitors', 'running', `Scraping #${hashtag} for "${product.name}"`))

      const run = await apify.actor('apify/tiktok-hashtag-scraper').call({
        hashtags: [hashtag],
        resultsPerPage: 20,
        shouldDownloadVideos: false,
        shouldDownloadCovers: false,
      })

      const { items } = await apify.dataset(run.defaultDatasetId).listItems()

      let upserted = 0
      for (const item of items) {
        const parsed = ApifyHashtagVideoSchema.safeParse(item)
        if (!parsed.success) continue

        const row = apifyHashtagVideoToDb(parsed.data, product.id)
        const { error } = await supabase
          .from('competitor_videos')
          .upsert(row, { onConflict: 'tiktok_video_id' })

        if (!error) upserted++
      }

      logs.push(log('scrape_competitors', 'success', `"${product.name}": ${upserted}/${items.length} competitor videos upserted`))
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      logs.push(log('scrape_competitors', 'error', `"${product.name}": ${msg}`))
    }
  }

  return logs
}
