import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'
import type { StepLog } from '@/types/database'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

function log(step: string, status: StepLog['status'], message: string): StepLog {
  return { step, status, message, timestamp: new Date().toISOString() }
}

const BriefingToolSchema = {
  name: 'save_briefing' as const,
  description: 'Save the daily briefing and per-product scripts',
  input_schema: {
    type: 'object' as const,
    required: ['summary', 'wins', 'opportunities', 'warnings', 'filming_schedule', 'scripts', 'hook_classifications'],
    properties: {
      summary: { type: 'string' as const, description: 'One-paragraph morning briefing summary' },
      wins: {
        type: 'array' as const,
        items: {
          type: 'object' as const,
          required: ['title', 'description'],
          properties: {
            title: { type: 'string' as const },
            description: { type: 'string' as const },
            metric: { type: 'string' as const },
          },
        },
      },
      opportunities: {
        type: 'array' as const,
        items: {
          type: 'object' as const,
          required: ['title', 'description'],
          properties: {
            title: { type: 'string' as const },
            description: { type: 'string' as const },
          },
        },
      },
      warnings: {
        type: 'array' as const,
        items: {
          type: 'object' as const,
          required: ['title', 'description'],
          properties: {
            title: { type: 'string' as const },
            description: { type: 'string' as const },
          },
        },
      },
      filming_schedule: {
        type: 'array' as const,
        items: {
          type: 'object' as const,
          required: ['product_id', 'product_name', 'priority', 'time_estimate_minutes', 'notes'],
          properties: {
            product_id: { type: 'string' as const },
            product_name: { type: 'string' as const },
            priority: { type: 'string' as const, enum: ['high', 'medium', 'low'] },
            time_estimate_minutes: { type: 'number' as const },
            notes: { type: 'string' as const },
          },
        },
      },
      scripts: {
        type: 'array' as const,
        items: {
          type: 'object' as const,
          required: ['product_id', 'hook', 'body_bullets', 'cta', 'hashtags'],
          properties: {
            product_id: { type: 'string' as const },
            hook: { type: 'string' as const },
            body_bullets: { type: 'array' as const, items: { type: 'string' as const } },
            cta: { type: 'string' as const },
            hashtags: { type: 'array' as const, items: { type: 'string' as const } },
            duration_seconds: { type: 'number' as const },
            style_notes: { type: 'string' as const },
          },
        },
      },
      hook_classifications: {
        type: 'array' as const,
        items: {
          type: 'object' as const,
          required: ['video_id', 'hook_type'],
          properties: {
            video_id: { type: 'string' as const },
            hook_type: { type: 'string' as const },
          },
        },
      },
    },
  },
}

const ResponseSchema = z.object({
  summary: z.string(),
  wins: z.array(z.object({ title: z.string(), description: z.string(), metric: z.string().optional() })),
  opportunities: z.array(z.object({ title: z.string(), description: z.string() })),
  warnings: z.array(z.object({ title: z.string(), description: z.string() })),
  filming_schedule: z.array(z.object({
    product_id: z.string(),
    product_name: z.string(),
    priority: z.enum(['high', 'medium', 'low']),
    time_estimate_minutes: z.number(),
    notes: z.string(),
  })),
  scripts: z.array(z.object({
    product_id: z.string(),
    hook: z.string(),
    body_bullets: z.array(z.string()),
    cta: z.string(),
    hashtags: z.array(z.string()),
    duration_seconds: z.number().optional(),
    style_notes: z.string().optional(),
  })),
  hook_classifications: z.array(z.object({
    video_id: z.string(),
    hook_type: z.string(),
  })),
})

export async function analyzeWithClaude(pipelineRunId: string): Promise<StepLog[]> {
  const logs: StepLog[] = []
  const supabase = createClient()

  logs.push(log('analyze', 'running', 'Gathering data for Claude analysis'))

  const [
    { data: videos },
    { data: competitorVideos },
    { data: products },
    { data: accounts },
  ] = await Promise.all([
    supabase.from('videos').select('*').order('posted_at', { ascending: false }).limit(50),
    supabase.from('competitor_videos').select('*').order('views', { ascending: false }).limit(50),
    supabase.from('products').select('*').eq('is_active', true),
    supabase.from('tiktok_accounts').select('*').eq('is_active', true),
  ])

  if (!videos?.length && !competitorVideos?.length) {
    logs.push(log('analyze', 'success', 'No video data to analyze'))
    return logs
  }

  const prompt = `You are an analytics assistant for a TikTok Shop affiliate creator in the beauty/skincare niche.

Analyze this data and produce a morning briefing with actionable filming guidance.

## Her TikTok Accounts
${JSON.stringify(accounts || [], null, 2)}

## Her Recent Videos (last 50)
${JSON.stringify(videos || [], null, 2)}

## Active Products She Promotes
${JSON.stringify(products || [], null, 2)}

## Top Competitor Videos (by views)
${JSON.stringify(competitorVideos || [], null, 2)}

## Instructions
1. Write a concise morning briefing summary (2-3 sentences)
2. Identify wins (videos that performed well), opportunities (gaps to exploit), and warnings (declining metrics or issues)
3. Create a filming schedule prioritizing products that need new content, ordered by potential ROI
4. Write a short-form video script for each active product with a compelling hook, bullet points, CTA, and hashtags
5. Classify each of her videos with a hook_type: 'question', 'story', 'stat', 'before_after', 'tutorial', 'reaction', 'trend', or 'direct'

Use the save_briefing tool to submit your analysis.`

  try {
    logs.push(log('analyze', 'running', 'Calling Claude API'))

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4000,
      tools: [BriefingToolSchema],
      tool_choice: { type: 'tool', name: 'save_briefing' },
      messages: [{ role: 'user', content: prompt }],
    })

    const toolBlock = response.content.find(b => b.type === 'tool_use')
    if (!toolBlock || toolBlock.type !== 'tool_use') {
      logs.push(log('analyze', 'error', 'Claude did not return tool_use block'))
      return logs
    }

    const parsed = ResponseSchema.safeParse(toolBlock.input)
    if (!parsed.success) {
      logs.push(log('analyze', 'error', `Validation failed: ${parsed.error.message}`))
      return logs
    }

    const data = parsed.data

    const { error: briefingError } = await supabase.from('briefings').insert({
      pipeline_run_id: pipelineRunId,
      summary: data.summary,
      wins: data.wins,
      opportunities: data.opportunities,
      warnings: data.warnings,
      filming_schedule: data.filming_schedule,
    })

    if (briefingError) {
      logs.push(log('analyze', 'error', `Briefing insert failed: ${briefingError.message}`))
      return logs
    }

    for (const script of data.scripts) {
      await supabase.from('scripts').insert({
        pipeline_run_id: pipelineRunId,
        product_id: script.product_id,
        hook: script.hook,
        body_bullets: script.body_bullets,
        cta: script.cta,
        hashtags: script.hashtags,
        duration_seconds: script.duration_seconds || null,
        style_notes: script.style_notes || null,
      })
    }

    for (const classification of data.hook_classifications) {
      await supabase
        .from('videos')
        .update({ hook_type: classification.hook_type })
        .eq('id', classification.video_id)
    }

    logs.push(log('analyze', 'success', `Briefing saved. ${data.scripts.length} scripts, ${data.hook_classifications.length} hook classifications`))
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    logs.push(log('analyze', 'error', `Claude API error: ${msg}`))
  }

  return logs
}
