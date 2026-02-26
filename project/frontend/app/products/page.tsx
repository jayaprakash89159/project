'use client'
import { useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import Header from '@/components/layout/Header'
import ProductCard from '@/components/products/ProductCard'
import FloatingCart from '@/components/cart/FloatingCart'
import { productsApi } from '@/lib/api'

function Products() {
  const searchParams = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [sort, setSort] = useState('')

  const params: any = {}
  if (search) params.search = search
  const cat = searchParams.get('category')
  if (cat) params.category = cat
  if (sort) params.ordering = sort

  const { data, isLoading } = useQuery({
    queryKey: ['products', params],
    queryFn: () => productsApi.list(params).then((r) => r.data),
  })

  const products = data?.results ?? data ?? []

  return (
    <>
      <Header />
      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)}
            className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none bg-white">
            <option value="">Sort by</option>
            <option value="price">Price: Low to High</option>
            <option value="-price">Price: High to Low</option>
            <option value="name">A-Z</option>
          </select>
        </div>

        {!isLoading && <p className="text-sm text-gray-500 mb-4">{products.length} products found</p>}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {isLoading
            ? Array.from({ length: 15 }).map((_, i) => (
                <div key={i} className="bg-white rounded-2xl p-4 space-y-3">
                  <div className="w-full h-36 rounded-xl bg-gray-100 animate-pulse" />
                  <div className="h-4 rounded bg-gray-100 animate-pulse" />
                  <div className="h-3 w-2/3 rounded bg-gray-100 animate-pulse" />
                </div>
              ))
            : products.length > 0
            ? products.map((p: any) => <ProductCard key={p.id} product={p} />)
            : (
              <div className="col-span-full text-center py-20 text-gray-500">
                <div className="text-6xl mb-4">🔍</div>
                <p className="text-lg font-medium">No products found</p>
              </div>
            )}
        </div>
      </main>
      <FloatingCart />
    </>
  )
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen text-green-600">Loading...</div>}>
      <Products />
    </Suspense>
  )
}
