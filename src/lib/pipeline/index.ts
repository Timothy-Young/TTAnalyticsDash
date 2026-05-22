import { createClient } from '@/lib/supabase/server'
import { scrapeOwnVideos, scrapeCompetitorVideos } from './apify'
import { analyzeWithClaude } from './analyze'
import type { StepLog } from '@/types/database'

export async function runPipeline(): Promise<{ runId: string; status: 'success' | 'error' }> {
  const supabase = createClient()

  const { data: run, error: createError } = await supabase
    .from('pipeline_runs')
    .insert({ status: 'running', steps_log: [] })
    .select('id')
    .single()

  if (createError || !run) {
    throw new Error(`Failed to create pipeline run: ${createError?.message}`)
  }

  const allLogs: StepLog[] = []

  async function updateLogs(newLogs: StepLog[]) {
    allLogs.push(...newLogs)
    await supabase
      .from('pipeline_runs')
      .update({ steps_log: allLogs })
      .eq('id', run.id)
  }

  try {
    const ownLogs = await scrapeOwnVideos()
    await updateLogs(ownLogs)

    const competitorLogs = await scrapeCompetitorVideos()
    await updateLogs(competitorLogs)

    const hasErrors = allLogs.some(l => l.status === 'error')
    if (hasErrors) {
      await supabase
        .from('pipeline_runs')
        .update({
          status: 'error',
          error_message: 'Scraping had errors — skipping analysis',
          completed_at: new Date().toISOString(),
        })
        .eq('id', run.id)
      return { runId: run.id, status: 'error' }
    }

    const analyzeLogs = await analyzeWithClaude(run.id)
    await updateLogs(analyzeLogs)

    const analyzeHasErrors = analyzeLogs.some(l => l.status === 'error')

    await supabase
      .from('pipeline_runs')
      .update({
        status: analyzeHasErrors ? 'error' : 'success',
        error_message: analyzeHasErrors ? 'Analysis step had errors' : null,
        completed_at: new Date().toISOString(),
      })
      .eq('id', run.id)

    return { runId: run.id, status: analyzeHasErrors ? 'error' : 'success' }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    allLogs.push({ step: 'pipeline', status: 'error', message: msg, timestamp: new Date().toISOString() })

    await supabase
      .from('pipeline_runs')
      .update({
        status: 'error',
        error_message: msg,
        steps_log: allLogs,
        completed_at: new Date().toISOString(),
      })
      .eq('id', run.id)

    return { runId: run.id, status: 'error' }
  }
}
