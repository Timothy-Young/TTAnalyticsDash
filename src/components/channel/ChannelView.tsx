'use client'

import { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TrendingUp, TrendingDown, Eye, Heart, BarChart2, Video, Activity } from 'lucide-react'
import { ChannelCharts } from './ChannelCharts'
import type { TikTokAccount, Video as VideoType } from '@/types/database'
import { subDays, isAfter, parseISO } from 'date-fns'

export function ChannelView({ accounts, videos }: { accounts: TikTokAccount[]; videos: VideoType[] }) {
  const [selectedAccount, setSelectedAccount] = useState<string>('all')

  const filtered = useMemo(() => {
    if (selectedAccount === 'all') return videos
    return videos.filter(v => v.account_id === selectedAccount)
  }, [videos, selectedAccount])

  const now = new Date()
  const thirtyDaysAgo = subDays(now, 30)
  const sixtyDaysAgo = subDays(now, 60)

  const current = filtered.filter(v => v.posted_at && isAfter(parseISO(v.posted_at), thirtyDaysAgo))
  const prior = filtered.filter(v => v.posted_at && isAfter(parseISO(v.posted_at), sixtyDaysAgo) && !isAfter(parseISO(v.posted_at), thirtyDaysAgo))

  const kpis = computeKpis(current, prior)
  const topVideos = [...current].sort((a, b) => b.views - a.views).slice(0, 5)

  const hashtags = useMemo(() => {
    const map = new Map<string, { count: number; totalViews: number; totalEngagement: number }>()
    for (const v of current) {
      const tags = extractHashtags(v.description || '')
      for (const tag of tags) {
        const existing = map.get(tag) || { count: 0, totalViews: 0, totalEngagement: 0 }
        existing.count++
        existing.totalViews += v.views
        existing.totalEngagement += (v.engagement_rate || 0)
        map.set(tag, existing)
      }
    }
    return Array.from(map.entries())
      .map(([tag, data]) => ({ tag, ...data, avgEngagement: data.totalEngagement / data.count }))
      .sort((a, b) => b.totalViews - a.totalViews)
      .slice(0, 10)
  }, [current])

  if (!videos.length) {
    return <EmptyState />
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-2xl text-foreground">Channel</h1>
        {accounts.length > 1 && (
          <Select value={selectedAccount} onValueChange={(v) => setSelectedAccount(v ?? 'all')}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All accounts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All accounts</SelectItem>
              {accounts.map(a => (
                <SelectItem key={a.id} value={a.id}>@{a.username}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard label="Views" value={fmt(kpis.views)} delta={kpis.viewsDelta} icon={<Eye className="h-4 w-4" />} />
        <KpiCard label="Likes" value={fmt(kpis.likes)} delta={kpis.likesDelta} icon={<Heart className="h-4 w-4" />} />
        <KpiCard label="Engagement" value={`${(kpis.engagement * 100).toFixed(1)}%`} delta={kpis.engagementDelta} icon={<Activity className="h-4 w-4" />} />
        <KpiCard label="Videos" value={String(kpis.videoCount)} delta={kpis.videoCountDelta} icon={<Video className="h-4 w-4" />} />
        <KpiCard label="Avg Views" value={fmt(kpis.avgViews)} delta={kpis.avgViewsDelta} icon={<BarChart2 className="h-4 w-4" />} />
      </div>

      <ChannelCharts videos={current} />

      <div className="space-y-3">
        <h2 className="font-semibold text-lg">Top Videos (30d)</h2>
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Video</TableHead>
                <TableHead className="text-right">Views</TableHead>
                <TableHead className="text-right">Likes</TableHead>
                <TableHead className="text-right">Engagement</TableHead>
                <TableHead>Hook</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topVideos.map(v => (
                <TableRow key={v.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {v.thumbnail_url && (
                        <img src={v.thumbnail_url} alt="" className="h-10 w-8 rounded object-cover" />
                      )}
                      <span className="text-sm truncate max-w-[200px]">{v.title || 'Untitled'}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">{fmt(v.views)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{fmt(v.likes)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {v.engagement_rate ? `${(Number(v.engagement_rate) * 100).toFixed(1)}%` : '—'}
                  </TableCell>
                  <TableCell>
                    {v.hook_type && (
                      <Badge variant="outline" className="text-xs">{v.hook_type}</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {topVideos.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    No videos in the last 30 days
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>

      {hashtags.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold text-lg">Hashtag Performance (30d)</h2>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hashtag</TableHead>
                  <TableHead className="text-right">Videos</TableHead>
                  <TableHead className="text-right">Total Views</TableHead>
                  <TableHead className="text-right">Avg Engagement</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hashtags.map(h => (
                  <TableRow key={h.tag}>
                    <TableCell className="font-mono text-sm text-coral">#{h.tag}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{h.count}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{fmt(h.totalViews)}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{(h.avgEngagement * 100).toFixed(1)}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}
    </div>
  )
}

function KpiCard({ label, value, delta, icon }: {
  label: string; value: string; delta: number; icon: React.ReactNode
}) {
  const isPositive = delta > 0
  const isZero = delta === 0 || isNaN(delta) || !isFinite(delta)
  return (
    <Card>
      <CardContent className="pt-4 pb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-muted-foreground">{label}</span>
          <span className="text-muted-foreground">{icon}</span>
        </div>
        <p className="text-xl font-bold text-foreground">{value}</p>
        {!isZero && (
          <div className={`flex items-center gap-1 text-xs mt-1 ${isPositive ? 'text-emerald-400' : 'text-destructive'}`}>
            {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {isPositive ? '+' : ''}{delta.toFixed(0)}% vs prior 30d
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function EmptyState() {
  return (
    <div className="space-y-6">
      <h1 className="font-display font-bold text-2xl text-foreground">Channel</h1>
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <BarChart2 className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-lg font-semibold text-foreground mb-2">No channel data yet</h2>
          <p className="text-sm text-muted-foreground max-w-md">
            Run the data pipeline from Settings to scrape your TikTok videos. Your channel analytics will appear here.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

function extractHashtags(text: string): string[] {
  const matches = text.match(/#(\w+)/g)
  if (!matches) return []
  return matches.map(m => m.slice(1).toLowerCase())
}

function computeKpis(current: VideoType[], prior: VideoType[]) {
  const sum = (arr: VideoType[], key: keyof VideoType) =>
    arr.reduce((s, v) => s + (Number(v[key]) || 0), 0)
  const avg = (arr: VideoType[], key: keyof VideoType) =>
    arr.length ? sum(arr, key) / arr.length : 0

  const views = sum(current, 'views')
  const priorViews = sum(prior, 'views')
  const likes = sum(current, 'likes')
  const priorLikes = sum(prior, 'likes')
  const engagement = avg(current, 'engagement_rate')
  const priorEngagement = avg(prior, 'engagement_rate')
  const avgViews = avg(current, 'views')
  const priorAvgViews = avg(prior, 'views')

  const pctChange = (cur: number, prev: number) => prev === 0 ? 0 : ((cur - prev) / prev) * 100

  return {
    views, viewsDelta: pctChange(views, priorViews),
    likes, likesDelta: pctChange(likes, priorLikes),
    engagement, engagementDelta: pctChange(engagement, priorEngagement),
    videoCount: current.length, videoCountDelta: pctChange(current.length, prior.length),
    avgViews, avgViewsDelta: pctChange(avgViews, priorAvgViews),
  }
}
