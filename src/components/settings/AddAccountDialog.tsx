'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { addAccount } from '@/lib/actions/accounts'

export function AddAccountDialog() {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="default" />}>
        Add Account
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add TikTok Account</DialogTitle>
        </DialogHeader>
        <form
          action={async (formData: FormData) => {
            // Strip leading "@" from username
            const raw = formData.get('username') as string
            if (raw) {
              formData.set('username', raw.replace(/^@/, ''))
            }
            const result = await addAccount(formData)
            if (result?.success) {
              setOpen(false)
            }
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Input
              name="username"
              placeholder="TikTok username (without @)"
              required
              autoFocus
            />
          </div>
          <Button type="submit" className="w-full">
            Add Account
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
