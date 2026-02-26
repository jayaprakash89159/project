'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle, Bike, Star, ToggleLeft, ToggleRight, MapPin } from 'lucide-react'
import Header from '@/components/layout/Header'
import { deliveryApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import toast from 'react-hot-toast'

export default function DeliveryDashboardPage() {
  const router = useRouter()
  const { user, isAuthenticated } = useAuthStore()
  const [assignments, setAssignments] = useState<any[]>([])
  const [available, setAvailable] = useState(true)
  const [loading, setLoading] = useState(false)
  const [actionId, setActionId] = useState<number | null>(null)

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'delivery_partner') { router.push('/'); return }
    fetchAssignments()
  }, [isAuthenticated])

  const fetchAssignments = async () => {
    setLoading(true)
    try { const r = await deliveryApi.myAssignments(); setAssignments(r.data) }
    catch {} finally { setLoading(false) }
  }

  const toggleAvail = async () => {
    try {
      const r = await deliveryApi.toggleAvailability()
      setAvailable(r.data.is_available)
      toast.success(r.data.is_available ? 'You are now online' : 'You are now offline')
    } catch { toast.error('Failed') }
  }

  const accept = async (id: number) => {
    setActionId(id)
    try { await deliveryApi.acceptOrder(id); toast.success('Order accepted!'); fetchAssignments() }
    catch { toast.error('Failed') } finally { setActionId(null) }
  }

  const next = async (id: number) => {
    setActionId(id)
    try { await deliveryApi.updateStatus(id); toast.success('Status updated!'); fetchAssignments() }
    catch { toast.error('Failed') } finally { setActionId(null) }
  }

  const NEXT_LABEL: Record<string, string> = {
    accepted: 'Mark Picked Up',
    picked_up: 'Out for Delivery',
    out_for_delivery: 'Mark Delivered',
  }

  const active = assignments.filter((a) => ['assigned','accepted','picked_up','out_for_delivery'].includes(a.status))
  const done = assignments.filter((a) => a.status === 'delivered')

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 py-6">
        <div className="bg-green-700 rounded-2xl p-5 text-white mb-6">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-white/70 text-sm mb-1">Delivery Partner</p>
              <h1 className="text-xl font-bold">{user?.full_name}</h1>
              <div className="flex items-center gap-3 mt-3">
                <div className="flex items-center gap-1 bg-white/20 rounded-lg px-2 py-1">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-semibold">4.8</span>
                </div>
                <div className="bg-white/20 rounded-lg px-2 py-1 text-sm">{done.length} deliveries</div>
              </div>
            </div>
            <button onClick={toggleAvail} className="flex items-center gap-2 bg-white/10 hover:bg-white/20 rounded-xl px-4 py-2.5">
              {available ? <ToggleRight className="w-6 h-6 text-green-300" /> : <ToggleLeft className="w-6 h-6 text-white/50" />}
              <span className="text-sm font-semibold">{available ? 'Online' : 'Offline'}</span>
            </button>
          </div>
        </div>

        <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Bike className="w-5 h-5 text-green-600" /> Active ({active.length})
        </h2>

        {active.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-gray-100 text-center mb-6">
            <div className="text-5xl mb-3">🚴</div>
            <p className="text-gray-500 text-sm">No active orders. Toggle online to receive orders!</p>
          </div>
        ) : (
          <div className="space-y-4 mb-6">
            {active.map((a) => (
              <div key={a.id} className="bg-white rounded-2xl p-5 border border-gray-100">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-bold">Order #{a.order_number}</p>
                    <p className="text-green-600 font-semibold">₹{a.order_total}</p>
                  </div>
                  <span className="text-xs font-semibold bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full capitalize">
                    {a.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex items-start gap-2 text-sm text-gray-500 mb-4">
                  <MapPin className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />{a.delivery_address}
                </div>
                <div className="flex gap-2">
                  {a.status === 'assigned' && (
                    <button onClick={() => accept(a.id)} disabled={actionId === a.id}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-xl text-sm disabled:opacity-60">
                      {actionId === a.id ? 'Loading...' : '✓ Accept Order'}
                    </button>
                  )}
                  {NEXT_LABEL[a.status] && (
                    <button onClick={() => next(a.id)} disabled={actionId === a.id}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-xl text-sm disabled:opacity-60">
                      {actionId === a.id ? 'Updating...' : NEXT_LABEL[a.status]}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {done.length > 0 && (
          <>
            <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" /> Completed ({done.length})
            </h2>
            <div className="space-y-3">
              {done.slice(0, 5).map((a) => (
                <div key={a.id} className="bg-white rounded-xl p-4 border border-gray-100 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-sm">#{a.order_number}</p>
                    <p className="text-gray-400 text-xs">{a.delivery_address}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">₹{a.order_total}</p>
                    <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">Delivered</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </>
  )
}
