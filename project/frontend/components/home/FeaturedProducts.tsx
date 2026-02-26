'use client'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { productsApi } from '@/lib/api'
import ProductCard from '@/components/products/ProductCard'

export default function FeaturedProducts() {
  const { data, isLoading } = useQuery({
    queryKey: ['featured'],
    queryFn: () => productsApi.featured().then((r) => r.data),
  })

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900">Featured Products</h2>
        <Link href="/products" className="text-green-600 font-semibold text-sm hover:text-green-700">See All →</Link>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {isLoading
          ? Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 space-y-3">
                <div className="w-full h-36 rounded-xl bg-gray-100 animate-pulse" />
                <div className="h-4 rounded bg-gray-100 animate-pulse" />
                <div className="h-3 w-2/3 rounded bg-gray-100 animate-pulse" />
              </div>
            ))
          : (data ?? []).map((p: any) => <ProductCard key={p.id} product={p} />)
        }
      </div>
    </section>
  )
}
