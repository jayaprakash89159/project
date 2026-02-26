'use client'
import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Package, ShoppingBag, DollarSign, Truck, AlertTriangle, RefreshCw,
  Users, Tag, BarChart2, PlusCircle, Pencil, Trash2, X, Check, Search,
  ChevronDown, Upload, TrendingUp, ShoppingCart, Box, Activity, ArrowUpRight,
  IndianRupee, Eye, ToggleLeft, ToggleRight, Save
} from 'lucide-react'
import Header from '@/components/layout/Header'
import { adminApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import toast from 'react-hot-toast'
import Image from 'next/image'

type Tab = 'overview' | 'orders' | 'products' | 'inventory' | 'users' | 'categories'

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  packed: 'bg-indigo-100 text-indigo-700',
  assigned: 'bg-purple-100 text-purple-700',
  picked_up: 'bg-orange-100 text-orange-700',
  out_for_delivery: 'bg-teal-100 text-teal-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
}

const STATUSES = ['pending', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery', 'delivered', 'cancelled']

export default function AdminDashboardPage() {
  const router = useRouter()
  const { user, isAuthenticated } = useAuthStore()
  const [tab, setTab] = useState<Tab>('overview')
  const [stats, setStats] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [inventory, setInventory] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [editProduct, setEditProduct] = useState<any>(null)
  const [editInventory, setEditInventory] = useState<any>(null)
  const [editUser, setEditUser] = useState<any>(null)
  const [showProductModal, setShowProductModal] = useState(false)
  const [productForm, setProductForm] = useState<any>({ name: '', slug: '', price: '', mrp: '', unit: '1 kg', brand: '', description: '', is_active: true, is_featured: false, stock_quantity: 0 })
  const [productImage, setProductImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>('')
  const [editCategory, setEditCategory] = useState<any>(null)
  const [categoryForm, setCategoryForm] = useState({ name: '', slug: '', description: '' })
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') { router.push('/'); return }
    loadAll()
  }, [isAuthenticated])

  useEffect(() => { loadTab() }, [tab])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [s, o] = await Promise.all([adminApi.stats(), adminApi.orders()])
      setStats(s.data)
      setOrders(o.data.results ?? o.data)
    } catch {}
    setLoading(false)
  }

  const loadTab = async () => {
    setLoading(true)
    try {
      if (tab === 'products' || tab === 'overview') {
        const r = await adminApi.allProducts()
        setProducts(r.data)
      }
      if (tab === 'inventory') {
        const r = await adminApi.inventory()
        setInventory(r.data)
      }
      if (tab === 'users') {
        const r = await adminApi.users()
        setUsers(r.data.results ?? r.data)
      }
      if (tab === 'categories') {
        const r = await adminApi.allCategories()
        setCategories(r.data)
      }
    } catch {}
    setLoading(false)
  }

  const updateOrderStatus = async (id: number, newStatus: string) => {
    try {
      await adminApi.updateOrderStatus(id, newStatus)
      setOrders(orders.map(o => o.id === id ? { ...o, status: newStatus } : o))
      toast.success('Status updated')
    } catch { toast.error('Failed') }
  }

  const handleProductSave = async () => {
    try {
      const fd = new FormData()
      Object.entries(productForm).forEach(([k, v]) => fd.append(k, String(v)))
      if (productImage) fd.append('image', productImage)

      if (editProduct) {
        await adminApi.updateProduct(editProduct.id, fd)
        toast.success('Product updated')
      } else {
        await adminApi.createProduct(fd)
        toast.success('Product created')
      }
      setShowProductModal(false)
      setEditProduct(null)
      setProductImage(null)
      setImagePreview('')
      loadTab()
    } catch (err: any) {
      toast.error(err.response?.data?.name?.[0] || 'Failed to save product')
    }
  }

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Deactivate this product?')) return
    try {
      await adminApi.deleteProduct(id)
      setProducts(products.map(p => p.id === id ? { ...p, is_active: false } : p))
      toast.success('Product deactivated')
    } catch { toast.error('Failed') }
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setProductImage(file)
      setImagePreview(URL.createObjectURL(file))
    }
  }

  const openEditProduct = (p: any) => {
    setEditProduct(p)
    setProductForm({
      name: p.name, slug: p.slug, price: p.price, mrp: p.mrp,
      unit: p.unit, brand: p.brand || '', description: p.description || '',
      is_active: p.is_active, is_featured: p.is_featured,
      stock_quantity: p.inventory?.quantity || 0,
      category: p.category?.id || '',
    })
    setImagePreview(p.image || '')
    setShowProductModal(true)
  }

  const openNewProduct = () => {
    setEditProduct(null)
    setProductForm({ name: '', slug: '', price: '', mrp: '', unit: '1 kg', brand: '', description: '', is_active: true, is_featured: false, stock_quantity: 0, category: '' })
    setProductImage(null)
    setImagePreview('')
    setShowProductModal(true)
  }

  const handleInvUpdate = async (productId: number) => {
    try {
      await adminApi.updateInventory(productId, { quantity: editInventory.quantity, low_stock_threshold: editInventory.threshold })
      setInventory(inventory.map(i => i.product_id === productId ? { ...i, quantity: editInventory.quantity, low_stock_threshold: editInventory.threshold } : i))
      setEditInventory(null)
      toast.success('Inventory updated')
    } catch { toast.error('Failed') }
  }

  const handleUserToggle = async (u: any) => {
    try {
      await adminApi.updateUser(u.id, { is_active: !u.is_active })
      setUsers(users.map(usr => usr.id === u.id ? { ...usr, is_active: !u.is_active } : usr))
      toast.success('User status updated')
    } catch { toast.error('Failed') }
  }

  const handleCategorySave = async () => {
    try {
      if (editCategory) {
        await adminApi.updateCategory(editCategory.id, categoryForm)
        toast.success('Category updated')
      } else {
        await adminApi.createCategory(categoryForm)
        toast.success('Category created')
      }
      setEditCategory(null)
      setCategoryForm({ name: '', slug: '', description: '' })
      loadTab()
    } catch { toast.error('Failed') }
  }

  const filteredOrders = orders.filter(o =>
    o.order_number?.toLowerCase().includes(search.toLowerCase()) ||
    o.user?.email?.toLowerCase().includes(search.toLowerCase())
  )

  const filteredProducts = products.filter(p =>
    p.name?.toLowerCase().includes(search.toLowerCase())
  )

  const MetricCard = ({ title, value, icon: Icon, color, sub }: any) => (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {sub && <p className="text-xs text-green-600 font-medium mt-1 flex items-center gap-1"><ArrowUpRight className="w-3 h-3" />{sub}</p>}
        </div>
        <div className={`p-3 rounded-xl ${color}`}><Icon className="w-5 h-5" /></div>
      </div>
    </div>
  )

  const TAB_CONFIG = [
    { id: 'overview', label: 'Overview', icon: BarChart2 },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'products', label: 'Products', icon: Box },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'users', label: 'Customers', icon: Users },
    { id: 'categories', label: 'Categories', icon: Tag },
  ]

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-gray-500 text-sm">Manage your HyperLocal store</p>
            </div>
            <button onClick={loadAll} className="flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 px-4 py-2 rounded-xl text-sm font-medium shadow-sm">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 bg-white rounded-2xl p-1 border border-gray-100 mb-6 overflow-x-auto shadow-sm">
            {TAB_CONFIG.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id as Tab)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${tab === id ? 'bg-green-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}>
                <Icon className="w-4 h-4" />{label}
              </button>
            ))}
          </div>

          {/* ── OVERVIEW ── */}
          {tab === 'overview' && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard title="Total Orders" value={stats.total_orders} icon={ShoppingCart} color="bg-blue-50 text-blue-600" sub={`${stats.today_orders} today`} />
                <MetricCard title="Total Revenue" value={`₹${Number(stats.total_revenue).toLocaleString('en-IN')}`} icon={IndianRupee} color="bg-green-50 text-green-600" sub={`₹${Number(stats.today_revenue || 0).toLocaleString('en-IN')} today`} />
                <MetricCard title="Customers" value={stats.total_customers} icon={Users} color="bg-purple-50 text-purple-600" sub={`${stats.new_customers_today} new today`} />
                <MetricCard title="Products" value={stats.total_products} icon={Box} color="bg-orange-50 text-orange-600" sub={`${stats.low_stock_alerts} low stock`} />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard title="Pending Orders" value={stats.pending_orders} icon={Activity} color="bg-yellow-50 text-yellow-600" />
                <MetricCard title="Delivery Partners" value={`${stats.active_delivery_partners}/${stats.total_delivery_partners}`} icon={Truck} color="bg-teal-50 text-teal-600" />
                <MetricCard title="Low Stock" value={stats.low_stock_alerts} icon={AlertTriangle} color="bg-red-50 text-red-600" />
                <MetricCard title="Week Revenue" value={`₹${Number(stats.week_revenue || 0).toLocaleString('en-IN')}`} icon={TrendingUp} color="bg-indigo-50 text-indigo-600" />
              </div>

              {/* Revenue Chart */}
              {stats.revenue_chart && (
                <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                  <h3 className="font-bold text-gray-900 mb-4">Revenue - Last 7 Days</h3>
                  <div className="flex items-end gap-3 h-40">
                    {stats.revenue_chart.map((d: any, i: number) => {
                      const max = Math.max(...stats.revenue_chart.map((x: any) => x.revenue)) || 1
                      const h = Math.max((d.revenue / max) * 100, 4)
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-xs text-gray-500">₹{Number(d.revenue).toFixed(0)}</span>
                          <div className="w-full bg-green-500 rounded-t-lg transition-all hover:bg-green-600" style={{ height: `${h}%` }} />
                          <span className="text-xs text-gray-400">{new Date(d.date).toLocaleDateString('en', { weekday: 'short' })}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Status + Payment breakdown */}
              <div className="grid md:grid-cols-2 gap-4">
                {stats.status_breakdown && (
                  <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <h3 className="font-bold text-gray-900 mb-4">Orders by Status</h3>
                    <div className="space-y-2">
                      {Object.entries(stats.status_breakdown).map(([s, count]: any) => (
                        <div key={s} className="flex items-center justify-between">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${STATUS_COLORS[s] || 'bg-gray-100 text-gray-700'}`}>{s.replace(/_/g, ' ')}</span>
                          <span className="font-bold text-sm">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {stats.payment_breakdown && (
                  <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
                    <h3 className="font-bold text-gray-900 mb-4">Payments by Method</h3>
                    <div className="space-y-2">
                      {Object.entries(stats.payment_breakdown).map(([m, count]: any) => (
                        <div key={m} className="flex items-center justify-between">
                          <span className="text-sm font-medium capitalize">{m.toUpperCase()}</span>
                          <span className="font-bold text-sm text-green-600">{count} orders</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── ORDERS ── */}
          {tab === 'orders' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-bold text-gray-900">All Orders ({filteredOrders.length})</h2>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="Search orders..." className="pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500 w-64" />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-500 uppercase">
                      <th className="text-left px-5 py-3">Order</th>
                      <th className="text-left px-5 py-3">Customer</th>
                      <th className="text-left px-5 py-3">Items</th>
                      <th className="text-left px-5 py-3">Total</th>
                      <th className="text-left px-5 py-3">Payment</th>
                      <th className="text-left px-5 py-3">Status</th>
                      <th className="text-left px-5 py-3">Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => (
                      <tr key={o.id} className="border-t border-gray-50 hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-sm">{o.order_number}</p>
                          <p className="text-gray-400 text-xs">{new Date(o.created_at).toLocaleString('en-IN')}</p>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-600">{o.user?.email || '-'}</td>
                        <td className="px-5 py-4 text-sm text-gray-600">{o.items?.length || 0} items</td>
                        <td className="px-5 py-4 font-bold text-sm">₹{o.total}</td>
                        <td className="px-5 py-4">
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${o.payment_status === 'paid' ? 'bg-green-100 text-green-700' : o.payment_status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                            {o.payment_method ? o.payment_method.toUpperCase() : ''} · {o.payment_status}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${STATUS_COLORS[o.status] || 'bg-gray-100 text-gray-600'}`}>
                            {o.status?.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <select value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                            className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-green-500">
                            {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredOrders.length === 0 && <div className="p-8 text-center text-gray-400">No orders found</div>}
              </div>
            </div>
          )}

          {/* ── PRODUCTS ── */}
          {tab === 'products' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="Search products..." className="pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none w-64" />
                </div>
                <button onClick={openNewProduct}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl text-sm font-semibold">
                  <PlusCircle className="w-4 h-4" /> Add Product
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50 text-xs text-gray-500 uppercase">
                        <th className="text-left px-5 py-3">Product</th>
                        <th className="text-left px-5 py-3">Category</th>
                        <th className="text-left px-5 py-3">Price</th>
                        <th className="text-left px-5 py-3">Stock</th>
                        <th className="text-left px-5 py-3">Status</th>
                        <th className="text-left px-5 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((p) => (
                        <tr key={p.id} className="border-t border-gray-50 hover:bg-gray-50">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-xl bg-gray-100 overflow-hidden shrink-0">
                                {p.image ? (
                                  <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-xl">🛒</div>
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-sm">{p.name}</p>
                                <p className="text-xs text-gray-400">{p.unit} · {p.brand}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-sm text-gray-600">{p.category?.name || '-'}</td>
                          <td className="px-5 py-4">
                            <p className="font-bold text-sm">₹{p.price}</p>
                            <p className="text-xs text-gray-400 line-through">₹{p.mrp}</p>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${(p.inventory?.available_quantity || 0) > 10 ? 'bg-green-100 text-green-700' : (p.inventory?.available_quantity || 0) > 0 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                              {p.inventory?.available_quantity ?? 0} units
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                              {p.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <button onClick={() => openEditProduct(p)} className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100">
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => handleDeleteProduct(p.id)} className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredProducts.length === 0 && <div className="p-8 text-center text-gray-400">No products found</div>}
                </div>
              </div>
            </div>
          )}

          {/* ── INVENTORY ── */}
          {tab === 'inventory' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-100">
                <h2 className="font-bold text-gray-900">Inventory Management</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-500 uppercase">
                      <th className="text-left px-5 py-3">Product</th>
                      <th className="text-left px-5 py-3">Available</th>
                      <th className="text-left px-5 py-3">Reserved</th>
                      <th className="text-left px-5 py-3">Low Stock At</th>
                      <th className="text-left px-5 py-3">Alert</th>
                      <th className="text-left px-5 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventory.map((inv) => (
                      <tr key={inv.product_id} className="border-t border-gray-50 hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {inv.product_image && <img src={inv.product_image} alt="" className="w-10 h-10 rounded-lg object-cover" />}
                            <p className="font-semibold text-sm">{inv.product_name}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {editInventory?.product_id === inv.product_id ? (
                            <input type="number" value={editInventory.quantity}
                              onChange={e => setEditInventory({ ...editInventory, quantity: Number(e.target.value) })}
                              className="w-20 border border-gray-200 rounded-lg px-2 py-1 text-sm" />
                          ) : (
                            <span className={`font-bold text-sm ${inv.available_quantity === 0 ? 'text-red-600' : inv.is_low_stock ? 'text-yellow-600' : 'text-green-600'}`}>
                              {inv.available_quantity}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-500">{inv.reserved_quantity}</td>
                        <td className="px-5 py-4">
                          {editInventory?.product_id === inv.product_id ? (
                            <input type="number" value={editInventory.threshold}
                              onChange={e => setEditInventory({ ...editInventory, threshold: Number(e.target.value) })}
                              className="w-20 border border-gray-200 rounded-lg px-2 py-1 text-sm" />
                          ) : (
                            <span className="text-sm text-gray-500">{inv.low_stock_threshold}</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          {inv.available_quantity === 0 ? (
                            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-red-100 text-red-700">Out of Stock</span>
                          ) : inv.is_low_stock ? (
                            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-yellow-100 text-yellow-700">Low Stock</span>
                          ) : (
                            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-green-100 text-green-700">OK</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          {editInventory?.product_id === inv.product_id ? (
                            <div className="flex gap-2">
                              <button onClick={() => handleInvUpdate(inv.product_id)} className="p-1.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100"><Check className="w-3.5 h-3.5" /></button>
                              <button onClick={() => setEditInventory(null)} className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"><X className="w-3.5 h-3.5" /></button>
                            </div>
                          ) : (
                            <button onClick={() => setEditInventory({ product_id: inv.product_id, quantity: inv.available_quantity, threshold: inv.low_stock_threshold })}
                              className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100"><Pencil className="w-3.5 h-3.5" /></button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── USERS ── */}
          {tab === 'users' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-100">
                <h2 className="font-bold text-gray-900">Customers ({users.length})</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-500 uppercase">
                      <th className="text-left px-5 py-3">Customer</th>
                      <th className="text-left px-5 py-3">Phone</th>
                      <th className="text-left px-5 py-3">Role</th>
                      <th className="text-left px-5 py-3">Joined</th>
                      <th className="text-left px-5 py-3">Status</th>
                      <th className="text-left px-5 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-t border-gray-50 hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-sm">{u.full_name || `${u.first_name} ${u.last_name}`}</p>
                          <p className="text-xs text-gray-400">{u.email}</p>
                        </td>
                        <td className="px-5 py-4 text-sm text-gray-600">{u.phone || '-'}</td>
                        <td className="px-5 py-4">
                          <span className="text-xs font-semibold px-2 py-1 rounded-full bg-blue-100 text-blue-700 capitalize">{u.role}</span>
                        </td>
                        <td className="px-5 py-4 text-xs text-gray-400">{new Date(u.created_at).toLocaleDateString('en-IN')}</td>
                        <td className="px-5 py-4">
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {u.is_active ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <button onClick={() => handleUserToggle(u)} className={`p-1.5 rounded-lg ${u.is_active ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}>
                            {u.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── CATEGORIES ── */}
          {tab === 'categories' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => { setEditCategory(null); setCategoryForm({ name: '', slug: '', description: '' }) }}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl text-sm font-semibold">
                  <PlusCircle className="w-4 h-4" /> Add Category
                </button>
              </div>

              {/* Add/Edit form */}
              <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-4">{editCategory ? 'Edit Category' : 'New Category'}</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
                    <input value={categoryForm.name} onChange={e => setCategoryForm({ ...categoryForm, name: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Slug</label>
                    <input value={categoryForm.slug} onChange={e => setCategoryForm({ ...categoryForm, slug: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                    <input value={categoryForm.description} onChange={e => setCategoryForm({ ...categoryForm, description: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                  </div>
                </div>
                <button onClick={handleCategorySave} className="mt-4 flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl text-sm font-semibold">
                  <Save className="w-4 h-4" /> {editCategory ? 'Update' : 'Create'}
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-500 uppercase">
                      <th className="text-left px-5 py-3">Name</th>
                      <th className="text-left px-5 py-3">Slug</th>
                      <th className="text-left px-5 py-3">Description</th>
                      <th className="text-left px-5 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.id} className="border-t border-gray-50 hover:bg-gray-50">
                        <td className="px-5 py-4 font-semibold text-sm">{c.name}</td>
                        <td className="px-5 py-4 text-sm text-gray-500">{c.slug}</td>
                        <td className="px-5 py-4 text-sm text-gray-500">{c.description || '-'}</td>
                        <td className="px-5 py-4">
                          <button onClick={() => { setEditCategory(c); setCategoryForm({ name: c.name, slug: c.slug, description: c.description || '' }) }}
                            className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100"><Pencil className="w-3.5 h-3.5" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── PRODUCT MODAL ── */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-bold text-lg text-gray-900">{editProduct ? 'Edit Product' : 'Add New Product'}</h3>
              <button onClick={() => setShowProductModal(false)} className="p-2 hover:bg-gray-100 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {/* Image Upload */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-2">Product Image</label>
                <div onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center cursor-pointer hover:border-green-400 hover:bg-green-50 transition-colors">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="h-32 mx-auto object-cover rounded-xl" />
                  ) : (
                    <div className="space-y-2">
                      <Upload className="w-8 h-8 text-gray-400 mx-auto" />
                      <p className="text-sm text-gray-500">Click to upload product image</p>
                      <p className="text-xs text-gray-400">PNG, JPG up to 5MB</p>
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Product Name', key: 'name', type: 'text' },
                  { label: 'Slug', key: 'slug', type: 'text' },
                  { label: 'Price (₹)', key: 'price', type: 'number' },
                  { label: 'MRP (₹)', key: 'mrp', type: 'number' },
                  { label: 'Unit', key: 'unit', type: 'text' },
                  { label: 'Brand', key: 'brand', type: 'text' },
                  { label: 'Stock Quantity', key: 'stock_quantity', type: 'number' },
                  { label: 'Category ID', key: 'category', type: 'number' },
                ].map(({ label, key, type }) => (
                  <div key={key}>
                    <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                    <input type={type} value={productForm[key] || ''}
                      onChange={e => setProductForm({ ...productForm, [key]: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                <textarea value={productForm.description || ''} onChange={e => setProductForm({ ...productForm, description: e.target.value })} rows={3}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" />
              </div>

              <div className="flex gap-6">
                {[{ key: 'is_active', label: 'Active' }, { key: 'is_featured', label: 'Featured' }].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={productForm[key]} onChange={e => setProductForm({ ...productForm, [key]: e.target.checked })} className="accent-green-600 w-4 h-4" />
                    <span className="text-sm font-medium">{label}</span>
                  </label>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={handleProductSave} className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2">
                  <Save className="w-4 h-4" /> {editProduct ? 'Update Product' : 'Create Product'}
                </button>
                <button onClick={() => setShowProductModal(false)} className="px-6 border border-gray-200 text-gray-600 font-semibold py-3 rounded-xl hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
