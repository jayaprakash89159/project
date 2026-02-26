'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Plus, Minus, ShoppingBasket } from 'lucide-react'
import { useCartStore } from '@/store/cart'
import { useAuthStore } from '@/store/auth'
import { useRouter } from 'next/navigation'

const PRODUCT_EMOJIS: Record<string, string> = {
  'fruit': '🍎', 'vegetable': '🥦', 'dairy': '🥛', 'milk': '🥛',
  'bread': '🍞', 'rice': '🌾', 'snack': '🍿', 'beverage': '🥤',
  'oil': '🫙', 'spice': '🌶️', 'egg': '🥚', 'meat': '🥩',
  'fish': '🐟', 'frozen': '🧊', 'personal': '🧴', 'home': '🏠',
}

const getEmoji = (name: string) => {
  const lower = name.toLowerCase()
  for (const [key, emoji] of Object.entries(PRODUCT_EMOJIS)) {
    if (lower.includes(key)) return emoji
  }
  return '🛒'
}

interface Product {
  id: number
  name: string
  slug: string
  price: number
  mrp: number
  unit: string
  image?: string
  is_in_stock: boolean
  current_stock: number
  discount_percentage: number
  category_name?: string
}

export default function ProductCard({ product }: { product: Product }) {
  const router = useRouter()
  const { isAuthenticated } = useAuthStore()
  const { cart, addItem, updateItem, removeItem } = useCartStore()
  const [loading, setLoading] = useState(false)
  const [imgError, setImgError] = useState(false)

  const cartItem = cart?.items.find((i) => i.product.id === product.id)
  const quantity = cartItem?.quantity || 0

  const handleAdd = async () => {
    if (!isAuthenticated) { router.push('/auth/login'); return }
    setLoading(true)
    try { await addItem(product.id) } finally { setLoading(false) }
  }

  const handleIncrease = async () => {
    if (!cartItem) return
    setLoading(true)
    try { await updateItem(cartItem.id, quantity + 1) } finally { setLoading(false) }
  }

  const handleDecrease = async () => {
    if (!cartItem) return
    setLoading(true)
    try {
      if (quantity === 1) await removeItem(cartItem.id)
      else await updateItem(cartItem.id, quantity - 1)
    } finally { setLoading(false) }
  }

  const hasImage = product.image && !imgError

  return (
    <div className="bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-md transition-all hover:-translate-y-0.5 duration-200">
      <Link href={`/products/${product.slug}`}>
        <div className="relative w-full h-36 bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center overflow-hidden">
          {product.discount_percentage > 0 && (
            <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-lg z-10 shadow">
              -{product.discount_percentage}%
            </span>
          )}
          {!product.is_in_stock && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-10">
              <span className="text-gray-500 font-semibold text-sm bg-gray-100 px-3 py-1 rounded-full">Out of Stock</span>
            </div>
          )}
          {hasImage ? (
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <span className="text-5xl drop-shadow-sm">{getEmoji(product.name)}</span>
          )}
        </div>
      </Link>

      <div className="p-3">
        <p className="text-xs text-gray-400 font-medium">{product.unit}</p>
        <Link href={`/products/${product.slug}`}>
          <h3 className="font-semibold text-gray-900 text-sm leading-tight mt-0.5 line-clamp-2 hover:text-green-700 transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-center justify-between mt-2.5">
          <div>
            <span className="font-bold text-gray-900 text-sm">₹{product.price}</span>
            {product.mrp > product.price && (
              <span className="text-xs text-gray-400 line-through ml-1.5">₹{product.mrp}</span>
            )}
          </div>

          {product.is_in_stock ? (
            quantity > 0 ? (
              <div className="flex items-center gap-1.5 bg-green-600 rounded-xl px-2 py-1 shadow-sm">
                <button onClick={handleDecrease} disabled={loading}
                  className="text-white w-5 h-5 flex items-center justify-center rounded hover:bg-green-700 transition-colors">
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-white font-bold text-sm min-w-4 text-center">{quantity}</span>
                <button onClick={handleIncrease} disabled={loading}
                  className="text-white w-5 h-5 flex items-center justify-center rounded hover:bg-green-700 transition-colors">
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button onClick={handleAdd} disabled={loading}
                className="flex items-center gap-1 bg-green-600 hover:bg-green-700 active:scale-95 text-white text-xs font-semibold px-3 py-2 rounded-xl transition-all disabled:opacity-50 shadow-sm">
                <Plus className="w-3 h-3" /> ADD
              </button>
            )
          ) : (
            <button disabled className="text-gray-400 text-xs px-3 py-2 rounded-xl border border-gray-200 cursor-not-allowed">N/A</button>
          )}
        </div>
      </div>
    </div>
  )
}
