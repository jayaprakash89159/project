'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ShoppingCart, Search, User, LogOut, Package, Zap } from 'lucide-react'
import { useAuthStore } from '@/store/auth'
import { useCartStore } from '@/store/cart'

export default function Header() {
  const router = useRouter()
  const { user, isAuthenticated, logout } = useAuthStore()
  const { totalItems, fetchCart } = useCartStore()
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (isAuthenticated) fetchCart()
  }, [isAuthenticated])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (search.trim()) router.push(`/products?search=${encodeURIComponent(search)}`)
  }

  const handleLogout = async () => {
    await logout()
    router.push('/auth/login')
  }

  return (
    <header className="bg-green-700 sticky top-0 z-40 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <div className="bg-yellow-400 rounded-xl p-1.5">
            <Zap className="w-5 h-5 text-green-800" />
          </div>
          <span className="text-white font-bold text-lg hidden sm:block">HyperLocal</span>
        </Link>

        <form onSubmit={handleSearch} className="flex-1 max-w-xl">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Search products...'
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-gray-900 text-sm focus:outline-none"
            />
          </div>
        </form>

        <div className="flex items-center gap-3 ml-auto shrink-0">
          <Link href="/cart" className="relative flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-xl">
            <ShoppingCart className="w-5 h-5" />
            <span className="hidden sm:block text-sm font-medium">Cart</span>
            {totalItems > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-yellow-400 text-green-900 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="relative">
              <button onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-xl">
                <User className="w-5 h-5" />
                <span className="hidden sm:block text-sm">{user?.first_name}</span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full mt-2 bg-white rounded-xl shadow-xl py-2 w-44 z-50">
                  <Link href="/orders" className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 text-sm" onClick={() => setMenuOpen(false)}>
                    <Package className="w-4 h-4" /> My Orders
                  </Link>
                  {user?.role === 'admin' && (
                    <Link href="/dashboard/admin" className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 text-sm" onClick={() => setMenuOpen(false)}>
                      Admin Panel
                    </Link>
                  )}
                  {user?.role === 'delivery_partner' && (
                    <Link href="/dashboard/delivery" className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 text-sm" onClick={() => setMenuOpen(false)}>
                      Deliveries
                    </Link>
                  )}
                  <hr className="my-1" />
                  <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 text-sm w-full">
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/auth/login" className="bg-white text-green-700 font-semibold px-4 py-2 rounded-xl text-sm">
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
