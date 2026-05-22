import { z } from 'zod'

export const ApifyVideoSchema = z.object({
  id: z.string(),
  text: z.string().optional().default(''),
  webVideoUrl: z.string().optional().default(''),
  videoMeta: z.object({
    coverUrl: z.string().optional().default(''),
    duration: z.number().optional().default(0),
  }).optional().default(() => ({ coverUrl: '', duration: 0 })),
  diggCount: z.number().optional().default(0),
  playCount: z.number().optional().default(0),
  commentCount: z.number().optional().default(0),
  shareCount: z.number().optional().default(0),
  createTimeISO: z.string().optional(),
  authorMeta: z.object({
    name: z.string().optional().default(''),
  }).optional().default(() => ({ name: '' })),
})

export type ApifyVideo = z.infer<typeof ApifyVideoSchema>

export const ApifyHashtagVideoSchema = z.object({
  id: z.string(),
  text: z.string().optional().default(''),
  webVideoUrl: z.string().optional().default(''),
  videoMeta: z.object({
    coverUrl: z.string().optional().default(''),
    duration: z.number().optional().default(0),
  }).optional().default(() => ({ coverUrl: '', duration: 0 })),
  diggCount: z.number().optional().default(0),
  playCount: z.number().optional().default(0),
  commentCount: z.number().optional().default(0),
  shareCount: z.number().optional().default(0),
  createTimeISO: z.string().optional(),
  authorMeta: z.object({
    name: z.string().optional().default(''),
  }).optional().default(() => ({ name: '' })),
})

export type ApifyHashtagVideo = z.infer<typeof ApifyHashtagVideoSchema>

function computeEngagement(likes: number, comments: number, shares: number, views: number): number | null {
  if (views === 0) return null
  return Number(((likes + comments + shares) / views).toFixed(4))
}

export function apifyVideoToDb(video: ApifyVideo, accountId: string) {
  return {
    tiktok_video_id: video.id,
    account_id: accountId,
    title: video.text?.slice(0, 500) || null,
    description: video.text || null,
    url: video.webVideoUrl || null,
    thumbnail_url: video.videoMeta?.coverUrl || null,
    views: video.playCount,
    likes: video.diggCount,
    comments: video.commentCount,
    shares: video.shareCount,
    engagement_rate: computeEngagement(video.diggCount, video.commentCount, video.shareCount, video.playCount),
    posted_at: video.createTimeISO || null,
  }
}

export function apifyHashtagVideoToDb(video: ApifyHashtagVideo, productId: string | null) {
  return {
    tiktok_video_id: video.id,
    product_id: productId,
    creator_username: video.authorMeta?.name || null,
    title: video.text?.slice(0, 500) || null,
    url: video.webVideoUrl || null,
    thumbnail_url: video.videoMeta?.coverUrl || null,
    views: video.playCount,
    likes: video.diggCount,
    comments: video.commentCount,
    shares: video.shareCount,
    engagement_rate: computeEngagement(video.diggCount, video.commentCount, video.shareCount, video.playCount),
    duration_seconds: video.videoMeta?.duration || null,
    posted_at: video.createTimeISO || null,
  }
}
