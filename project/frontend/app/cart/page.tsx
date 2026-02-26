'use client'
import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft } from 'lucide-react'
import Header from '@/components/layout/Header'
import { useCartStore } from '@/store/cart'
import { useAuthStore } from '@/store/auth'

export default function CartPage() {
  const router = useRouter()
  const { isAuthenticated } = useAuthStore()
  const { cart, fetchCart, updateItem, removeItem, isLoading } = useCartStore()

  useEffect(() => {
    if (!isAuthenticated) { router.push('/auth/login'); return }
    fetchCart()
  }, [isAuthenticated])

  const subtotal = Number(cart?.total_price || 0)
  const deliveryFee = subtotal > 199 ? 0 : 25
  const total = subtotal + deliveryFee

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-600 mb-4 text-sm font-medium">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Your Cart</h1>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 flex gap-4">
                <div className="w-20 h-20 rounded-xl bg-gray-100 animate-pulse shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 rounded bg-gray-100 animate-pulse" />
                  <div className="h-3 w-1/2 rounded bg-gray-100 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : !cart || cart.items.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-8xl mb-4">🛒</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
            <Link href="/products" className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-3 rounded-xl inline-flex items-center gap-2 mt-4">
              <ShoppingBag className="w-4 h-4" /> Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {cart.items.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl p-4 flex gap-4 border border-gray-100">
                <div className="w-20 h-20 rounded-xl bg-green-50 flex items-center justify-center text-3xl shrink-0">🛒</div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 text-sm">{item.product.name}</h3>
                  <p className="text-gray-400 text-xs">{item.product.unit}</p>
                  <p className="text-green-600 font-bold mt-1">₹{item.product.price}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <button onClick={() => removeItem(item.id)} className="text-gray-300 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-2 bg-green-600 rounded-xl px-2 py-1.5">
                    <button onClick={() => updateItem(item.id, item.quantity - 1)} className="text-white w-5 h-5 flex items-center justify-center">
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-white font-bold text-sm min-w-4 text-center">{item.quantity}</span>
                    <button onClick={() => updateItem(item.id, item.quantity + 1)} className="text-white w-5 h-5 flex items-center justify-center">
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-sm font-semibold">₹{Number(item.total_price).toFixed(0)}</span>
                </div>
              </div>
            ))}

            <div className="bg-white rounded-2xl p-5 border border-gray-100 space-y-2 text-sm">
              <h3 className="font-bold text-gray-900 mb-3">Bill Details</h3>
              <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Fee</span>
                <span className={deliveryFee === 0 ? 'text-green-600 font-semibold' : ''}>{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}</span>
              </div>
              <hr className="my-2" />
              <div className="flex justify-between font-bold text-base"><span>Total</span><span>₹{total.toFixed(2)}</span></div>
            </div>

            <button onClick={() => router.push('/checkout')}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3.5 rounded-xl text-base transition-colors">
              Proceed to Checkout →
            </button>
          </div>
        )}
      </main>
    </>
  )
}
