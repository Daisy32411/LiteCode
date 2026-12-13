import { ShoppingBag } from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { Page } from '../components/Page'

export function StorePage() {
  return (
    <Page title="Store">
      <section className="panel" aria-label="Store catalog">
        <EmptyState icon={<ShoppingBag size={24} />} title="No items yet" />
      </section>
    </Page>
  )
}
