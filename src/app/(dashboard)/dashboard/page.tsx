import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Trophy, Lightbulb, AlertTriangle, Clock, Video, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import type { Briefing, BriefingItem, FilmingScheduleItem } from '@/types/database'

export default async function DashboardPage() {
  const supabase = createClient()

  const { data: briefing } = await supabase
    .from('briefings')
    .select('*')
    .order('generated_at', { ascending: false })
    .limit(1)
    .single()

  if (!briefing) {
    return <EmptyState />
  }

  const b = briefing as unknown as Briefing

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-3xl text-foreground">Good Morning</h1>
        <p className="text-muted-foreground mt-1">
          {new Date(b.generated_at).toLocaleDateString('en-US', {
            weekday: 'long', month: 'long', day: 'numeric',
          })}
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <p className="text-foreground leading-relaxed">{b.summary}</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {b.wins.length > 0 && (
          <BriefingSection
            title="Wins"
            icon={<Trophy className="h-4 w-4" />}
            items={b.wins}
            colorClass="border-emerald-500/30 bg-emerald-500/5"
            badgeClass="bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
          />
        )}
        {b.opportunities.length > 0 && (
          <BriefingSection
            title="Opportunities"
            icon={<Lightbulb className="h-4 w-4" />}
            items={b.opportunities}
            colorClass="border-coral/30 bg-coral/5"
            badgeClass="bg-coral/20 text-coral border-coral/30"
          />
        )}
        {b.warnings.length > 0 && (
          <BriefingSection
            title="Warnings"
            icon={<AlertTriangle className="h-4 w-4" />}
            items={b.warnings}
            colorClass="border-amber-500/30 bg-amber-500/5"
            badgeClass="bg-amber-500/20 text-amber-400 border-amber-500/30"
          />
        )}
      </div>

      {b.filming_schedule.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display font-semibold text-lg flex items-center gap-2">
            <Video className="h-5 w-5 text-coral" />
            Filming Schedule
          </h2>
          <div className="space-y-2">
            {b.filming_schedule.map((item, i) => (
              <FilmingCard key={i} item={item} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function BriefingSection({
  title, icon, items, colorClass, badgeClass,
}: {
  title: string
  icon: React.ReactNode
  items: BriefingItem[]
  colorClass: string
  badgeClass: string
}) {
  return (
    <Card className={colorClass}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          {icon} {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item, i) => (
          <div key={i}>
            {i > 0 && <Separator className="mb-3" />}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">{item.title}</span>
                {item.metric && (
                  <Badge className={badgeClass} variant="outline">{item.metric}</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{item.description}</p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function FilmingCard({ item }: { item: FilmingScheduleItem }) {
  const priorityColors = {
    high: 'bg-coral/20 text-coral border-coral/30',
    medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    low: 'bg-muted text-muted-foreground border-border',
  }

  return (
    <Card>
      <CardContent className="flex items-center justify-between py-4">
        <div className="flex items-center gap-4">
          <Badge variant="outline" className={priorityColors[item.priority]}>
            {item.priority}
          </Badge>
          <div>
            <p className="text-sm font-medium text-foreground">{item.product_name}</p>
            <p className="text-xs text-muted-foreground">{item.notes}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" /> {item.time_estimate_minutes}m
          </span>
          <Link href={`/products/${item.product_id}`}>
            <Button variant="ghost" size="sm">
              Script <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyState() {
  return (
    <div className="space-y-6">
      <h1 className="font-display font-bold text-3xl text-foreground">Good Morning</h1>
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Video className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-lg font-semibold text-foreground mb-2">No briefing yet</h2>
          <p className="text-sm text-muted-foreground max-w-md mb-6">
            Run the data pipeline to scrape your TikTok videos, analyze competitor content, and generate your personalized morning briefing.
          </p>
          <Link href="/settings">
            <Button>
              Go to Settings <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
