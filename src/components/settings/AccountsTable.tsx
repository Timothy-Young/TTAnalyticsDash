'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { toggleAccount, deleteAccount } from '@/lib/actions/accounts'
import { AddAccountDialog } from './AddAccountDialog'
import { TikTokAccount } from '@/types/database'

interface AccountsTableProps {
  accounts: TikTokAccount[]
}

export function AccountsTable({ accounts }: AccountsTableProps) {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <AddAccountDialog />
      </div>

      {accounts.length === 0 ? (
        <p className="text-muted-foreground text-sm py-8 text-center">
          No TikTok accounts added yet. Click &apos;Add Account&apos; to get started.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Username</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Added</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.map((account) => (
              <TableRow key={account.id}>
                <TableCell className="font-medium font-mono">
                  @{account.username}
                </TableCell>
                <TableCell>
                  <Badge variant={account.is_active ? 'default' : 'secondary'}>
                    {account.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Switch
                    checked={account.is_active}
                    onCheckedChange={(checked: boolean) =>
                      toggleAccount(account.id, checked)
                    }
                  />
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {new Date(account.created_at).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <AlertDialog>
                    <AlertDialogTrigger render={<Button variant="ghost" size="sm" />}>
                      Remove
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove account?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will remove @{account.username} from your account list. Historical data is preserved.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteAccount(account.id)}
                        >
                          Remove
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
