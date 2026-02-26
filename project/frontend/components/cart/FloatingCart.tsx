'use client'
import { useRouter } from 'next/navigation'
import { ShoppingCart } from 'lucide-react'
import { useCartStore } from '@/store/cart'
import { useAuthStore } from '@/store/auth'

export default function FloatingCart() {
  const router = useRouter()
  const { isAuthenticated } = useAuthStore()
  const { cart, totalItems } = useCartStore()

  if (!isAuthenticated || !cart || totalItems === 0) return null

  return (
    <button
      onClick={() => router.push('/cart')}
      className="fixed bottom-6 right-6 z-50 bg-green-600 text-white rounded-2xl shadow-2xl px-5 py-3 flex items-center gap-3 hover:bg-green-700 transition-colors"
    >
      <ShoppingCart className="w-5 h-5" />
      <span className="font-bold">{totalItems} item{totalItems !== 1 ? 's' : ''}</span>
      <span className="text-green-200">•</span>
      <span className="font-bold">₹{Number(cart.total_price).toFixed(0)}</span>
    </button>
  )
}
