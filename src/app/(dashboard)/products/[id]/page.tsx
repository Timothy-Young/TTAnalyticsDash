import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ScriptDisplay } from '@/components/products/ScriptDisplay'
import { ArrowLeft, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import type { Product, Script, Video } from '@/types/database'

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient()

  const [{ data: product }, { data: script }, { data: videos }] = await Promise.all([
    supabase.from('products').select('*').eq('id', params.id).single(),
    supabase
      .from('scripts')
      .select('*')
      .eq('product_id', params.id)
      .order('generated_at', { ascending: false })
      .limit(1)
      .single(),
    supabase
      .from('videos')
      .select('*')
      .eq('product_id', params.id)
      .order('posted_at', { ascending: false })
      .limit(20),
  ])

  if (!product) notFound()

  const p = product as unknown as Product
  const s = script as unknown as Script | null
  const vids = (videos ?? []) as Video[]

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/products">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" /> Products
          </Button>
        </Link>
      </div>

      <div>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="font-display font-bold text-2xl text-foreground">{p.name}</h1>
          <Badge variant={p.is_active ? 'default' : 'secondary'}>
            {p.is_active ? 'Active' : 'Inactive'}
          </Badge>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          {p.commission_rate != null && <span>Commission: {Number(p.commission_rate)}%</span>}
          {p.tiktok_shop_url && (
            <a href={p.tiktok_shop_url} target="_blank" rel="noopener noreferrer" className="text-coral hover:underline">
              TikTok Shop →
            </a>
          )}
        </div>
        {p.notes && <p className="text-sm text-muted-foreground mt-2">{p.notes}</p>}
      </div>

      <div className="space-y-3">
        <h2 className="font-semibold text-lg">AI Script</h2>
        {s ? (
          <ScriptDisplay script={s} />
        ) : (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-8 text-center">
              <Package className="h-8 w-8 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">
                No script generated yet. Run the pipeline to generate an AI script for this product.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {vids.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold text-lg">Tagged Videos</h2>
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
                {vids.map(v => (
                  <TableRow key={v.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {v.thumbnail_url && (
                          <img src={v.thumbnail_url} alt="" className="h-10 w-8 rounded object-cover" />
                        )}
                        <span className="text-sm truncate max-w-[200px]">{v.title || 'Untitled'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {v.views >= 1000 ? `${(v.views / 1000).toFixed(1)}K` : v.views}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {v.likes >= 1000 ? `${(v.likes / 1000).toFixed(1)}K` : v.likes}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {v.engagement_rate ? `${(Number(v.engagement_rate) * 100).toFixed(1)}%` : '—'}
                    </TableCell>
                    <TableCell>
                      {v.hook_type && <Badge variant="outline" className="text-xs">{v.hook_type}</Badge>}
                    </TableCell>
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
