'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Plus } from 'lucide-react'
import { addProduct } from '@/lib/actions/products'

export function AddProductDialog() {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setPending(true)
    setError(null)
    const result = await addProduct(formData)
    setPending(false)
    if (result.error) {
      setError(result.error)
    } else {
      setOpen(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm"><Plus className="h-4 w-4 mr-2" /> Add Product</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Product</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Name *</label>
            <Input name="name" placeholder="e.g. CeraVe Moisturizing Cream" required />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">TikTok Shop URL</label>
            <Input name="tiktok_shop_url" placeholder="https://..." />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Commission Rate (%)</label>
            <Input name="commission_rate" type="number" step="0.01" min="0" max="100" placeholder="e.g. 12.50" />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Notes</label>
            <Input name="notes" placeholder="Any notes about this product" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? 'Adding...' : 'Add Product'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
