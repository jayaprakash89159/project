'use client'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { productsApi } from '@/lib/api'

const EMOJIS: Record<string, string> = {
  'fruits-vegetables': '🥬', 'dairy-breakfast': '🥛',
  'snacks-munchies': '🍿', 'cold-drinks-juices': '🥤',
  'instant-frozen': '🍜', 'tea-coffee': '☕',
}
const COLORS = ['bg-green-50','bg-blue-50','bg-orange-50','bg-purple-50','bg-red-50','bg-yellow-50']

export default function CategoryCarousel() {
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => productsApi.categories().then((r) => r.data.results ?? r.data),
  })

  return (
    <section>
      <h2 className="text-xl font-bold text-gray-900 mb-4">Shop by Category</h2>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2 shrink-0">
                <div className="w-16 h-16 rounded-2xl bg-gray-100 animate-pulse" />
                <div className="w-12 h-3 rounded bg-gray-100 animate-pulse" />
              </div>
            ))
          : (data ?? []).map((cat: any, i: number) => (
              <Link key={cat.id} href={`/products?category=${cat.slug}`} className="flex flex-col items-center gap-2 shrink-0">
                <div className={`w-16 h-16 rounded-2xl ${COLORS[i % COLORS.length]} flex items-center justify-center text-3xl`}>
                  {EMOJIS[cat.slug] ?? '🛒'}
                </div>
                <span className="text-xs font-medium text-gray-600 text-center max-w-16 leading-tight">{cat.name}</span>
              </Link>
            ))}
      </div>
    </section>
  )
}
