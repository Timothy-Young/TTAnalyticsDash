'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Play, Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react'
import type { PipelineRun } from '@/types/database'
import { formatDistanceToNow } from 'date-fns'

export function PipelineStatus({ lastRun }: { lastRun: PipelineRun | null }) {
  const [running, setRunning] = useState(false)
  const [currentRun, setCurrentRun] = useState<PipelineRun | null>(lastRun)
  const [error, setError] = useState<string | null>(null)

  async function triggerPipeline() {
    setRunning(true)
    setError(null)
    try {
      const res = await fetch('/api/pipeline', { method: 'POST' })
      if (!res.ok) {
        const body = await res.json()
        setError(body.error || 'Pipeline failed')
        return
      }
      const statusRes = await fetch('/api/pipeline/status')
      const { lastRun: updated } = await statusRes.json()
      setCurrentRun(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to trigger pipeline')
    } finally {
      setRunning(false)
    }
  }

  const statusBadge = currentRun ? (
    currentRun.status === 'success' ? (
      <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
        <CheckCircle2 className="h-3 w-3 mr-1" /> Success
      </Badge>
    ) : currentRun.status === 'error' ? (
      <Badge variant="destructive">
        <XCircle className="h-3 w-3 mr-1" /> Error
      </Badge>
    ) : (
      <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
        <Loader2 className="h-3 w-3 mr-1 animate-spin" /> Running
      </Badge>
    )
  ) : null

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Data Pipeline</CardTitle>
        <Button
          size="sm"
          onClick={triggerPipeline}
          disabled={running}
        >
          {running ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Running...</>
          ) : (
            <><Play className="h-4 w-4 mr-2" /> Run Now</>
          )}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && (
          <p className="text-sm text-destructive">{error}</p>
        )}
        {currentRun ? (
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              {statusBadge}
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatDistanceToNow(new Date(currentRun.started_at), { addSuffix: true })}
              </span>
            </div>
            {currentRun.error_message && (
              <p className="text-sm text-destructive">{currentRun.error_message}</p>
            )}
            {currentRun.steps_log?.length > 0 && (
              <div className="space-y-1 mt-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Steps</p>
                {currentRun.steps_log.map((step, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    {step.status === 'success' ? (
                      <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />
                    ) : step.status === 'error' ? (
                      <XCircle className="h-3 w-3 text-destructive shrink-0" />
                    ) : (
                      <Loader2 className="h-3 w-3 text-amber-400 animate-spin shrink-0" />
                    )}
                    <span className="text-muted-foreground truncate">{step.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No pipeline runs yet. Click &quot;Run Now&quot; to scrape TikTok data and generate your briefing.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
