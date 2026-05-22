'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import type { Video } from '@/types/database'
import { format, parseISO, startOfWeek } from 'date-fns'

export function ChannelCharts({ videos }: { videos: Video[] }) {
  const viewsOverTime = useMemo(() => {
    const map = new Map<string, { date: string; views: number; engagement: number; count: number }>()
    for (const v of videos) {
      if (!v.posted_at) continue
      const week = format(startOfWeek(parseISO(v.posted_at)), 'MMM d')
      const existing = map.get(week) || { date: week, views: 0, engagement: 0, count: 0 }
      existing.views += v.views
      existing.engagement += Number(v.engagement_rate || 0)
      existing.count++
      map.set(week, existing)
    }
    return Array.from(map.values())
      .map(d => ({ ...d, avgEngagement: d.count ? +(d.engagement / d.count * 100).toFixed(1) : 0 }))
      .reverse()
  }, [videos])

  const postingFrequency = useMemo(() => {
    const map = new Map<string, number>()
    for (const v of videos) {
      if (!v.posted_at) continue
      const week = format(startOfWeek(parseISO(v.posted_at)), 'MMM d')
      map.set(week, (map.get(week) || 0) + 1)
    }
    return Array.from(map.entries())
      .map(([week, count]) => ({ week, count }))
      .reverse()
  }, [videos])

  if (!viewsOverTime.length) return null

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Views Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={viewsOverTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 5% 14%)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(240 5% 55%)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(240 5% 55%)' }} />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(240 5% 7%)', border: '1px solid hsl(240 5% 14%)', borderRadius: 8 }}
                labelStyle={{ color: 'hsl(30 25% 94%)' }}
                itemStyle={{ color: 'hsl(30 25% 94%)' }}
              />
              <Line type="monotone" dataKey="views" stroke="#FF4D6D" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Avg Engagement % Over Time</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={viewsOverTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 5% 14%)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(240 5% 55%)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(240 5% 55%)' }} />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(240 5% 7%)', border: '1px solid hsl(240 5% 14%)', borderRadius: 8 }}
                labelStyle={{ color: 'hsl(30 25% 94%)' }}
                itemStyle={{ color: 'hsl(30 25% 94%)' }}
              />
              <Line type="monotone" dataKey="avgEngagement" stroke="#10b981" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Posting Frequency (per week)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={postingFrequency}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(240 5% 14%)" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'hsl(240 5% 55%)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(240 5% 55%)' }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ backgroundColor: 'hsl(240 5% 7%)', border: '1px solid hsl(240 5% 14%)', borderRadius: 8 }}
                labelStyle={{ color: 'hsl(30 25% 94%)' }}
                itemStyle={{ color: 'hsl(30 25% 94%)' }}
              />
              <Bar dataKey="count" fill="#FF4D6D" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
