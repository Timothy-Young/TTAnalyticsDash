import { createClient } from '@/lib/supabase/server'
import { Card } from '@/components/ui/card'
import { ProductsTable } from '@/components/products/ProductsTable'
import { AddProductDialog } from '@/components/products/AddProductDialog'
import type { Product } from '@/types/database'

export default async function ProductsPage() {
  const supabase = createClient()

  const { data: products } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: true })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-2xl text-foreground">Products</h1>
        <AddProductDialog />
      </div>

      <Card>
        <ProductsTable products={(products ?? []) as Product[]} />
      </Card>
    </div>
  )
}
