'use client'
import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle, Package, Bike, Truck, MapPin, Clock } from 'lucide-react'
import Header from '@/components/layout/Header'
import { ordersApi } from '@/lib/api'

const STEPS = [
  { key: 'confirmed', label: 'Confirmed', icon: <CheckCircle className="w-5 h-5" /> },
  { key: 'packed', label: 'Packed', icon: <Package className="w-5 h-5" /> },
  { key: 'picked_up', label: 'Picked Up', icon: <Bike className="w-5 h-5" /> },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: <Truck className="w-5 h-5" /> },
  { key: 'delivered', label: 'Delivered', icon: <CheckCircle className="w-5 h-5" /> },
]

const ORDER = ['pending','confirmed','packed','assigned','picked_up','out_for_delivery','delivered']

export default function OrderTrackingPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.id as string
  const [order, setOrder] = useState<any>(null)
  const [live, setLive] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    ordersApi.detail(Number(orderId)).then((r) => setOrder(r.data)).catch(() => router.push('/'))

    const wsUrl = `${process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000'}/ws/orders/${orderId}/`
    try {
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws
      ws.onopen = () => setLive(true)
      ws.onclose = () => setLive(false)
      ws.onmessage = (e) => {
        const d = JSON.parse(e.data)
        if (d.type === 'order_update') setOrder((prev: any) => prev ? { ...prev, status: d.status } : prev)
        else if (d.type === 'order_status' && d.data) setOrder(d.data)
      }
    } catch {}

    return () => { wsRef.current?.close() }
  }, [orderId])

  const curIdx = ORDER.indexOf(order?.status || 'pending')

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 py-6">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-600 mb-4 text-sm font-medium">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Track Order</h1>
          <div className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${live ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
            <div className={`w-2 h-2 rounded-full ${live ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
            {live ? 'Live' : 'Offline'}
          </div>
        </div>

        {!order ? (
          <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 rounded-2xl bg-gray-100 animate-pulse" />)}</div>
        ) : (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl p-5 border border-gray-100">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="text-xs text-gray-400">Order Number</p>
                  <p className="font-bold text-gray-900">{order.order_number}</p>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1.5 rounded-full ${order.status === 'delivered' ? 'bg-green-100 text-green-700' : order.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                  {order.status_display}
                </span>
              </div>
              {order.delivery_address && (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <MapPin className="w-4 h-4 text-green-600" />
                  {order.delivery_address.street}, {order.delivery_address.city}
                </div>
              )}
              <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                <Clock className="w-4 h-4 text-green-600" />
                Estimated: 10-15 minutes
              </div>
            </div>

            {order.status !== 'cancelled' && (
              <div className="bg-white rounded-2xl p-5 border border-gray-100">
                <h2 className="font-bold text-gray-900 mb-5">Order Progress</h2>
                <div className="space-y-1">
                  {STEPS.map((step, i) => {
                    const stepIdx = ORDER.indexOf(step.key)
                    const done = stepIdx < curIdx || (step.key === 'confirmed' && curIdx >= 1)
                    const active = stepIdx === curIdx
                    return (
                      <div key={step.key} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${done || active ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-400'}`}>
                            {step.icon}
                          </div>
                          {i < STEPS.length - 1 && <div className={`w-0.5 h-8 mt-1 ${done ? 'bg-green-500' : 'bg-gray-200'}`} />}
                        </div>
                        <div className="flex-1 pb-6 pt-2">
                          <p className={`font-semibold text-sm ${done || active ? 'text-gray-900' : 'text-gray-400'}`}>{step.label}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl p-5 border border-gray-100">
              <h2 className="font-bold text-gray-900 mb-4">Items</h2>
              <div className="space-y-2">
                {order.items?.map((item: any) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-700">{item.quantity}× {item.product_name}</span>
                    <span className="font-semibold">₹{item.total_price}</span>
                  </div>
                ))}
                <hr /><div className="flex justify-between font-bold"><span>Total</span><span>₹{order.total}</span></div>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  )
}
