'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Copy, Check, Clock, Sparkles } from 'lucide-react'
import type { Script } from '@/types/database'

export function ScriptDisplay({ script }: { script: Script }) {
  const [copied, setCopied] = useState(false)

  function formatFullScript(): string {
    const lines = [
      `HOOK: ${script.hook}`,
      '',
      'BODY:',
      ...script.body_bullets.map(b => `• ${b}`),
      '',
      `CTA: ${script.cta}`,
      '',
      `HASHTAGS: ${script.hashtags.map(h => `#${h}`).join(' ')}`,
    ]
    if (script.duration_seconds) lines.push('', `DURATION: ${script.duration_seconds}s`)
    if (script.style_notes) lines.push('', `STYLE: ${script.style_notes}`)
    return lines.join('\n')
  }

  async function copyToClipboard() {
    await navigator.clipboard.writeText(formatFullScript())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-coral" />
          <span className="text-sm text-muted-foreground">
            Generated {new Date(script.generated_at).toLocaleDateString()}
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={copyToClipboard}>
          {copied ? (
            <><Check className="h-4 w-4 mr-2 text-emerald-400" /> Copied!</>
          ) : (
            <><Copy className="h-4 w-4 mr-2" /> Copy Full Script</>
          )}
        </Button>
      </div>

      <Card className="border-coral/20 bg-coral/5">
        <CardContent className="pt-6">
          <p className="text-xl font-bold text-foreground leading-tight">{script.hook}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Body Points</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {script.body_bullets.map((bullet, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                <span className="text-coral mt-0.5">•</span>
                {bullet}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="border-emerald-500/20 bg-emerald-500/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Call to Action</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm font-semibold text-foreground">{script.cta}</p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        {script.hashtags.map(tag => (
          <Badge key={tag} variant="outline" className="text-coral border-coral/30">
            #{tag}
          </Badge>
        ))}
      </div>

      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        {script.duration_seconds && (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" /> {script.duration_seconds}s
          </span>
        )}
        {script.style_notes && (
          <span>{script.style_notes}</span>
        )}
      </div>
    </div>
  )
}
