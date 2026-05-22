'use client'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Trash2, ArrowRight } from 'lucide-react'
import { toggleProduct, deleteProduct } from '@/lib/actions/products'
import Link from 'next/link'
import type { Product } from '@/types/database'

export function ProductsTable({ products }: { products: Product[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Commission</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map(p => (
          <TableRow key={p.id}>
            <TableCell>
              <div>
                <p className="font-medium text-sm">{p.name}</p>
                {p.notes && <p className="text-xs text-muted-foreground">{p.notes}</p>}
              </div>
            </TableCell>
            <TableCell>
              {p.commission_rate != null ? (
                <Badge variant="outline">{Number(p.commission_rate)}%</Badge>
              ) : '—'}
            </TableCell>
            <TableCell>
              <Switch
                checked={p.is_active}
                onCheckedChange={(checked) => toggleProduct(p.id, checked)}
              />
            </TableCell>
            <TableCell className="text-right space-x-2">
              <Link href={`/products/${p.id}`}>
                <Button variant="ghost" size="sm">
                  Script <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => deleteProduct(p.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
        {products.length === 0 && (
          <TableRow>
            <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
              No products yet. Add your first product to get started.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
