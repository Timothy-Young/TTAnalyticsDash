'use client'

import { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ExternalLink, Eye, Heart, Activity, Search, TrendingUp, Clock, Hash } from 'lucide-react'
import type { Product, CompetitorVideo } from '@/types/database'

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

export function ResearchView({ products, competitorVideos }: {
  products: Product[]
  competitorVideos: CompetitorVideo[]
}) {
  const [selectedProduct, setSelectedProduct] = useState<string>(products[0]?.id || '')

  const filtered = useMemo(() => {
    if (!selectedProduct) return competitorVideos
    return competitorVideos.filter(v => v.product_id === selectedProduct)
  }, [competitorVideos, selectedProduct])

  const patterns = useMemo(() => {
    const creators = new Map<string, { videos: number; totalViews: number }>()
    const hookStyles = new Map<string, number>()
    const durations: number[] = []
    const hashtags = new Map<string, number>()

    for (const v of filtered) {
      if (v.creator_username) {
        const c = creators.get(v.creator_username) || { videos: 0, totalViews: 0 }
        c.videos++
        c.totalViews += v.views
        creators.set(v.creator_username, c)
      }
      if (v.hook_style) hookStyles.set(v.hook_style, (hookStyles.get(v.hook_style) || 0) + 1)
      if (v.duration_seconds) durations.push(v.duration_seconds)

      const tags = (v.title || '').match(/#(\w+)/g)
      if (tags) tags.forEach(t => {
        const tag = t.slice(1).toLowerCase()
        hashtags.set(tag, (hashtags.get(tag) || 0) + 1)
      })
    }

    const topCreators = Array.from(creators.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.totalViews - a.totalViews)
      .slice(0, 5)

    const topHookStyles = Array.from(hookStyles.entries())
      .map(([style, count]) => ({ style, count }))
      .sort((a, b) => b.count - a.count)

    const avgDuration = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0

    const topHashtags = Array.from(hashtags.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    return { topCreators, topHookStyles, avgDuration, topHashtags }
  }, [filtered])

  if (!competitorVideos.length) {
    return (
      <div className="space-y-6">
        <h1 className="font-display font-bold text-2xl text-foreground">Research</h1>
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Search className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-lg font-semibold text-foreground mb-2">No competitor data yet</h2>
            <p className="text-sm text-muted-foreground max-w-md">
              Add products and run the pipeline to scrape competitor videos. Trending patterns and top creators will appear here.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display font-bold text-2xl text-foreground">Research</h1>

      {products.length > 1 && (
        <Tabs value={selectedProduct} onValueChange={setSelectedProduct}>
          <TabsList>
            {products.map(p => (
              <TabsTrigger key={p.id} value={p.id}>{p.name}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3" /> Top Creators
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {patterns.topCreators.map(c => (
              <div key={c.name} className="flex items-center justify-between text-sm">
                <span className="text-foreground">@{c.name}</span>
                <span className="text-muted-foreground">{fmt(c.totalViews)} views</span>
              </div>
            ))}
            {patterns.topCreators.length === 0 && (
              <p className="text-xs text-muted-foreground">No data</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Activity className="h-3 w-3" /> Hook Styles
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {patterns.topHookStyles.map(h => (
              <div key={h.style} className="flex items-center justify-between text-sm">
                <Badge variant="outline" className="text-xs">{h.style}</Badge>
                <span className="text-muted-foreground">{h.count}</span>
              </div>
            ))}
            {patterns.topHookStyles.length === 0 && (
              <p className="text-xs text-muted-foreground">Run pipeline for hook analysis</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" /> Avg Duration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">
              {patterns.avgDuration ? `${patterns.avgDuration}s` : '—'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Hash className="h-3 w-3" /> Top Hashtags
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1">
              {patterns.topHashtags.map(h => (
                <Badge key={h.tag} variant="outline" className="text-xs text-coral border-coral/30">
                  #{h.tag}
                </Badge>
              ))}
              {patterns.topHashtags.length === 0 && (
                <p className="text-xs text-muted-foreground">No data</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <h2 className="font-semibold text-lg">Competitor Videos</h2>
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Video</TableHead>
                <TableHead>Creator</TableHead>
                <TableHead className="text-right">Views</TableHead>
                <TableHead className="text-right">Likes</TableHead>
                <TableHead className="text-right">Engagement</TableHead>
                <TableHead>Hook</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.slice(0, 30).map(v => (
                <TableRow key={v.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {v.thumbnail_url && (
                        <img src={v.thumbnail_url} alt="" className="h-10 w-8 rounded object-cover" />
                      )}
                      <span className="text-sm truncate max-w-[180px]">{v.title || 'Untitled'}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {v.creator_username ? `@${v.creator_username}` : '—'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">{fmt(v.views)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{fmt(v.likes)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {v.engagement_rate ? `${(Number(v.engagement_rate) * 100).toFixed(1)}%` : '—'}
                  </TableCell>
                  <TableCell>
                    {v.hook_style && <Badge variant="outline" className="text-xs">{v.hook_style}</Badge>}
                  </TableCell>
                  <TableCell>
                    {v.url && (
                      <a href={v.url} target="_blank" rel="noopener noreferrer" className="text-coral hover:text-coral/80">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    No competitor videos for this product yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  )
}
