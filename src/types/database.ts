export interface TikTokAccount {
  id: string
  username: string
  is_active: boolean
  created_at: string
}

export interface Video {
  id: string
  tiktok_video_id: string
  account_id: string | null
  title: string | null
  description: string | null
  url: string | null
  thumbnail_url: string | null
  views: number
  likes: number
  comments: number
  shares: number
  engagement_rate: number | null
  posted_at: string | null
  hook_type: string | null
  product_id: string | null
  scraped_at: string
}

export interface Product {
  id: string
  name: string
  tiktok_shop_url: string | null
  commission_rate: number | null
  notes: string | null
  is_active: boolean
  created_at: string
}

export interface CompetitorVideo {
  id: string
  tiktok_video_id: string
  product_id: string | null
  creator_username: string | null
  title: string | null
  url: string | null
  thumbnail_url: string | null
  views: number
  likes: number
  comments: number
  shares: number
  engagement_rate: number | null
  duration_seconds: number | null
  hook_style: string | null
  posted_at: string | null
  scraped_at: string
}

export interface BriefingItem {
  title: string
  description: string
  metric?: string
}

export interface FilmingScheduleItem {
  product_id: string
  product_name: string
  priority: 'high' | 'medium' | 'low'
  time_estimate_minutes: number
  notes: string
}

export interface Briefing {
  id: string
  pipeline_run_id: string | null
  generated_at: string
  summary: string
  wins: BriefingItem[]
  opportunities: BriefingItem[]
  warnings: BriefingItem[]
  filming_schedule: FilmingScheduleItem[]
}

export interface Script {
  id: string
  pipeline_run_id: string | null
  product_id: string | null
  generated_at: string
  hook: string
  body_bullets: string[]
  cta: string
  hashtags: string[]
  duration_seconds: number | null
  style_notes: string | null
}

export interface StepLog {
  step: string
  status: 'running' | 'success' | 'error'
  message: string
  timestamp: string
}

export interface PipelineRun {
  id: string
  started_at: string
  completed_at: string | null
  status: 'running' | 'success' | 'error'
  error_message: string | null
  steps_log: StepLog[]
}
