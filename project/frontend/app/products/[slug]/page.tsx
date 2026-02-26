'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Plus, Minus, ShoppingCart, Tag, Package,
  Star, TruckIcon, Shield, Zap, ChevronRight
} from 'lucide-react'
import Header from '@/components/layout/Header'
import { productsApi } from '@/lib/api'
import { useCartStore } from '@/store/cart'
import { useAuthStore } from '@/store/auth'
import toast from 'react-hot-toast'

const PRODUCT_EMOJIS: Record<string, string> = {
  fruit: '🍎', vegetable: '🥦', dairy: '🥛', milk: '🥛',
  bread: '🍞', rice: '🌾', snack: '🍿', beverage: '🥤',
  oil: '🫙', spice: '🌶️', egg: '🥚', meat: '🥩',
  fish: '🐟', frozen: '🧊', personal: '🧴', home: '🏠',
}
const getEmoji = (name: string) => {
  const lower = name.toLowerCase()
  for (const [key, emoji] of Object.entries(PRODUCT_EMOJIS)) {
    if (lower.includes(key)) return emoji
  }
  return '🛒'
}

export default function ProductDetailPage() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string
  const { isAuthenticated } = useAuthStore()
  const { cart, addItem, updateItem, removeItem } = useCartStore()
  const [product, setProduct] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [imgError, setImgError] = useState(false)
  const [qty, setQty] = useState(1)
  const [addLoading, setAddLoading] = useState(false)

  useEffect(() => {
    productsApi.detail(slug)
      .then(r => { setProduct(r.data); setLoading(false) })
      .catch(() => { setLoading(false); router.push('/products') })
  }, [slug])

  const cartItem = cart?.items.find((i: any) => i.product.id === product?.id)
  const cartQty = cartItem?.quantity || 0

  const handleAddToCart = async () => {
    if (!isAuthenticated) { router.push('/auth/login'); return }
    setAddLoading(true)
    try {
      await addItem(product.id, qty)
    } catch {
      // error toast handled in cart store
    } finally { setAddLoading(false) }
  }

  const handleIncrease = async () => {
    if (!cartItem) return
    setAddLoading(true)
    try { await updateItem(cartItem.id, cartQty + 1) } finally { setAddLoading(false) }
  }

  const handleDecrease = async () => {
    if (!cartItem) return
    setAddLoading(true)
    try {
      if (cartQty === 1) await removeItem(cartItem.id)
      else await updateItem(cartItem.id, cartQty - 1)
    } finally { setAddLoading(false) }
  }

  if (loading) return (
    <>
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-6 animate-pulse space-y-4">
        <div className="h-64 bg-gray-100 rounded-2xl" />
        <div className="h-8 w-2/3 bg-gray-100 rounded" />
        <div className="h-4 w-1/3 bg-gray-100 rounded" />
        <div className="h-20 bg-gray-100 rounded-2xl" />
      </div>
    </>
  )

  if (!product) return null

  const hasDiscount = Number(product.mrp) > Number(product.price)
  const hasImage = product.image && !imgError

  return (
    <>
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-6 pb-32">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1 text-xs text-gray-400 mb-4">
          <Link href="/" className="hover:text-green-600">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href="/products" className="hover:text-green-600">Products</Link>
          {product.category && (
            <>
              <ChevronRight className="w-3 h-3" />
              <Link href={`/products?category=${product.category.slug}`} className="hover:text-green-600">
                {product.category.name}
              </Link>
            </>
          )}
          <ChevronRight className="w-3 h-3" />
          <span className="text-gray-600 truncate max-w-32">{product.name}</span>
        </nav>

        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-600 mb-4 text-sm font-medium hover:text-gray-900">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Image */}
          <div className="relative">
            <div className="aspect-square rounded-3xl overflow-hidden bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center shadow-sm">
              {hasImage ? (
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  onError={() => setImgError(true)}
                />
              ) : (
                <span className="text-9xl">{getEmoji(product.name)}</span>
              )}
            </div>
            {hasDiscount && (
              <div className="absolute top-4 left-4 bg-red-500 text-white text-sm font-bold px-3 py-1 rounded-xl shadow">
                {product.discount_percentage}% OFF
              </div>
            )}
            {!product.is_in_stock && (
              <div className="absolute inset-0 bg-white/80 rounded-3xl flex items-center justify-center">
                <span className="bg-gray-800 text-white font-semibold text-lg px-6 py-2 rounded-full">Out of Stock</span>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-4">
            {product.category && (
              <Link href={`/products?category=${product.category.slug}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1 rounded-full hover:bg-green-100 transition-colors">
                <Tag className="w-3 h-3" /> {product.category.name}
              </Link>
            )}

            <div>
              <h1 className="text-2xl font-bold text-gray-900 leading-tight">{product.name}</h1>
              <p className="text-gray-500 text-sm mt-1">{product.unit}{product.brand ? ` · ${product.brand}` : ''}</p>
            </div>

            {/* Price */}
            <div className="flex items-end gap-3">
              <span className="text-3xl font-bold text-gray-900">₹{product.price}</span>
              {hasDiscount && (
                <>
                  <span className="text-lg text-gray-400 line-through mb-0.5">₹{product.mrp}</span>
                  <span className="text-sm font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-lg mb-0.5">
                    Save ₹{(Number(product.mrp) - Number(product.price)).toFixed(0)}
                  </span>
                </>
              )}
            </div>

            {/* Stock badge */}
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-gray-400" />
              <span className={`text-sm font-medium ${product.is_in_stock ? 'text-green-600' : 'text-red-600'}`}>
                {product.is_in_stock
                  ? product.current_stock <= 10
                    ? `Only ${product.current_stock} left in stock!`
                    : 'In Stock'
                  : 'Out of Stock'}
              </span>
            </div>

            {/* Description */}
            {product.description && (
              <div className="bg-gray-50 rounded-2xl p-4">
                <h3 className="font-semibold text-gray-900 text-sm mb-2">About this product</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{product.description}</p>
              </div>
            )}

            {/* Tags */}
            {product.tags && (
              <div className="flex flex-wrap gap-2">
                {product.tags.split(',').filter(Boolean).map((tag: string) => (
                  <span key={tag.trim()} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
                    #{tag.trim()}
                  </span>
                ))}
              </div>
            )}

            {/* Qty picker + Add to cart */}
            {product.is_in_stock && (
              <div className="space-y-3">
                {cartQty === 0 ? (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-3 bg-gray-100 rounded-xl px-3 py-2">
                      <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-7 h-7 flex items-center justify-center text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-200">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-bold text-gray-900 w-6 text-center">{qty}</span>
                      <button onClick={() => setQty(Math.min(product.current_stock, qty + 1))} className="w-7 h-7 flex items-center justify-center text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-200">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <button onClick={handleAddToCart} disabled={addLoading}
                      className="flex-1 bg-green-600 hover:bg-green-700 active:scale-98 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-60 shadow-sm">
                      <ShoppingCart className="w-5 h-5" />
                      {addLoading ? 'Adding...' : 'Add to Cart'}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-3 bg-green-600 rounded-xl px-4 py-3 shadow">
                      <button onClick={handleDecrease} disabled={addLoading} className="text-white hover:bg-green-700 w-7 h-7 flex items-center justify-center rounded-lg">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-white font-bold text-lg w-6 text-center">{cartQty}</span>
                      <button onClick={handleIncrease} disabled={addLoading} className="text-white hover:bg-green-700 w-7 h-7 flex items-center justify-center rounded-lg">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <Link href="/cart" className="flex-1 border-2 border-green-600 text-green-600 font-semibold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-green-50">
                      <ShoppingCart className="w-5 h-5" /> View Cart
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { icon: TruckIcon, title: 'Fast Delivery', sub: '10-15 mins' },
                { icon: Shield, title: 'Quality', sub: '100% fresh' },
                { icon: Zap, title: 'Free Delivery', sub: 'Above ₹199' },
              ].map(({ icon: Icon, title, sub }) => (
                <div key={title} className="flex flex-col items-center text-center p-3 bg-gray-50 rounded-2xl">
                  <Icon className="w-5 h-5 text-green-600 mb-1" />
                  <p className="text-xs font-semibold text-gray-800">{title}</p>
                  <p className="text-xs text-gray-400">{sub}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Sticky bottom bar (mobile) */}
      {product.is_in_stock && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t shadow-xl z-40 md:hidden">
          <div className="max-w-lg mx-auto">
            {cartQty === 0 ? (
              <button onClick={handleAddToCart} disabled={addLoading}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-60">
                <ShoppingCart className="w-5 h-5" />
                {addLoading ? 'Adding...' : `Add to Cart • ₹${product.price}`}
              </button>
            ) : (
              <div className="flex gap-3">
                <div className="flex items-center gap-3 bg-green-600 rounded-xl px-4 py-3">
                  <button onClick={handleDecrease} className="text-white"><Minus className="w-4 h-4" /></button>
                  <span className="text-white font-bold text-lg w-6 text-center">{cartQty}</span>
                  <button onClick={handleIncrease} className="text-white"><Plus className="w-4 h-4" /></button>
                </div>
                <Link href="/cart" className="flex-1 bg-gray-900 text-white font-semibold py-3 rounded-xl flex items-center justify-center">
                  Go to Cart →
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
