'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, MapPin, Plus, Smartphone, CreditCard, Banknote, ShieldCheck, Loader2 } from 'lucide-react'
import Header from '@/components/layout/Header'
import { useCartStore } from '@/store/cart'
import { useAuthStore } from '@/store/auth'
import { authApi, ordersApi, paymentsApi } from '@/lib/api'
import toast from 'react-hot-toast'

interface Address {
  id: number; label: string; street: string; city: string; state: string; pincode: string; is_default: boolean
}

type PaymentMethod = 'upi' | 'card' | 'cod'

const PAYMENT_OPTIONS = [
  {
    id: 'upi' as PaymentMethod,
    label: 'UPI',
    subtitle: 'PhonePe, GPay, Paytm & more',
    icon: Smartphone,
    color: 'text-purple-600',
    bg: 'bg-purple-50',
    border: 'border-purple-500',
  },
  {
    id: 'card' as PaymentMethod,
    label: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, RuPay',
    icon: CreditCard,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-500',
  },
  {
    id: 'cod' as PaymentMethod,
    label: 'Cash on Delivery',
    subtitle: 'Pay when your order arrives',
    icon: Banknote,
    color: 'text-green-600',
    bg: 'bg-green-50',
    border: 'border-green-500',
  },
]

declare global {
  interface Window {
    Razorpay: any
  }
}

export default function CheckoutPage() {
  const router = useRouter()
  const { isAuthenticated, user } = useAuthStore()
  const { cart, fetchCart } = useCartStore()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [selectedAddress, setSelectedAddress] = useState<number | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi')
  const [loading, setLoading] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [newAddr, setNewAddr] = useState({ label: 'Home', street: '', city: '', state: '', pincode: '' })

  useEffect(() => {
    if (!isAuthenticated) { router.push('/auth/login'); return }
    fetchCart()
    authApi.getAddresses().then((r) => {
      const list = r.data.results ?? r.data
      setAddresses(list)
      const def = list.find((a: Address) => a.is_default)
      if (def) setSelectedAddress(def.id)
    }).catch(() => {})

    // Load Razorpay SDK
    if (!document.querySelector('script[src*="razorpay"]')) {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      document.body.appendChild(script)
    }
  }, [isAuthenticated])

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await authApi.createAddress({ ...newAddr, is_default: addresses.length === 0 })
      setAddresses([...addresses, res.data])
      setSelectedAddress(res.data.id)
      setShowAdd(false)
      toast.success('Address added!')
    } catch { toast.error('Failed to add address') }
  }

  const handleCheckout = async () => {
    if (!selectedAddress) { toast.error('Please select a delivery address'); return }
    if (!cart || cart.items.length === 0) { toast.error('Your cart is empty'); return }
    setLoading(true)

    try {
      // 1) Create order in backend
      const orderRes = await ordersApi.create({
        address_id: selectedAddress,
        payment_method: paymentMethod,
        customer_notes: '',
      })
      const order = orderRes.data.order

      if (paymentMethod === 'cod') {
        toast.success('Order placed! Cash on Delivery.')
        router.push(`/order-success?order_id=${order.id}`)
        return
      }

      // 2) Create Razorpay order
      const rzRes = await paymentsApi.createRazorpayOrder({
        order_id: order.id,
        payment_method: paymentMethod,
      })
      const rzData = rzRes.data

      // 3) Open Razorpay checkout
      const options: any = {
        key: rzData.razorpay_key,
        amount: rzData.amount,
        currency: rzData.currency,
        name: 'HyperLocal',
        description: `Order ${rzData.order_number}`,
        order_id: rzData.razorpay_order_id,
        prefill: {
          name: rzData.customer_name,
          email: rzData.customer_email,
          contact: rzData.customer_phone,
        },
        theme: { color: '#16a34a' },
        handler: async (response: any) => {
          try {
            await paymentsApi.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })
            toast.success('Payment successful! 🎉')
            router.push(`/order-success?order_id=${order.id}`)
          } catch {
            toast.error('Payment verification failed. Contact support.')
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false)
            toast.error('Payment cancelled')
          },
        },
      }

      // Set payment method preference
      if (paymentMethod === 'upi') {
        options.config = { display: { blocks: { upi: { name: 'Pay using UPI', instruments: [{ method: 'upi' }] } }, sequence: ['block.upi'], preferences: { show_default_blocks: false } } }
      } else if (paymentMethod === 'card') {
        options.config = { display: { blocks: { card: { name: 'Pay using Card', instruments: [{ method: 'card' }] } }, sequence: ['block.card'], preferences: { show_default_blocks: false } } }
      }

      const rzCheckout = new window.Razorpay(options)
      rzCheckout.open()
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Checkout failed')
      setLoading(false)
    }
  }

  const subtotal = Number(cart?.total_price || 0)
  const deliveryFee = subtotal > 199 ? 0 : 25

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 py-6 pb-32">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-gray-600 mb-4 text-sm font-medium">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>

        <div className="space-y-5">
          {/* Delivery Address */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-green-600" /> Delivery Address
              </h2>
              <button onClick={() => setShowAdd(!showAdd)} className="text-green-600 text-sm font-semibold flex items-center gap-1">
                <Plus className="w-4 h-4" /> Add New
              </button>
            </div>

            {showAdd && (
              <form onSubmit={handleAddAddress} className="bg-gray-50 rounded-xl p-4 mb-4 space-y-3">
                {[
                  { label: 'Street', key: 'street', placeholder: '123 Main Street' },
                  { label: 'City', key: 'city', placeholder: 'Mumbai' },
                  { label: 'State', key: 'state', placeholder: 'Maharashtra' },
                  { label: 'Pincode', key: 'pincode', placeholder: '400001' },
                ].map(({ label, key, placeholder }) => (
                  <div key={key}>
                    <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                    <input required value={(newAddr as any)[key]}
                      onChange={(e) => setNewAddr({ ...newAddr, [key]: e.target.value })}
                      placeholder={placeholder}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                  </div>
                ))}
                <div className="flex gap-2">
                  <button type="submit" className="bg-green-600 text-white text-sm font-semibold px-4 py-2 rounded-lg">Save</button>
                  <button type="button" onClick={() => setShowAdd(false)} className="text-sm text-gray-500 px-4">Cancel</button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {addresses.map((addr) => (
                <label key={addr.id} className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${selectedAddress === addr.id ? 'border-green-500 bg-green-50' : 'border-gray-100'}`}>
                  <input type="radio" name="address" checked={selectedAddress === addr.id}
                    onChange={() => setSelectedAddress(addr.id)} className="mt-1 accent-green-600" />
                  <div>
                    <div className="font-semibold text-sm">{addr.label}
                      {addr.is_default && <span className="ml-2 bg-green-100 text-green-700 text-xs px-1.5 py-0.5 rounded">Default</span>}
                    </div>
                    <div className="text-gray-500 text-xs mt-0.5">{addr.street}, {addr.city} - {addr.pincode}</div>
                  </div>
                </label>
              ))}
              {addresses.length === 0 && <p className="text-gray-400 text-sm text-center py-4">No addresses yet. Add one above.</p>}
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100">
            <h2 className="font-bold text-gray-900 mb-4">Payment Method</h2>
            <div className="space-y-3">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon
                const selected = paymentMethod === opt.id
                return (
                  <label key={opt.id} className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${selected ? `${opt.border} ${opt.bg}` : 'border-gray-100 hover:border-gray-200'}`}>
                    <input type="radio" name="payment" checked={selected}
                      onChange={() => setPaymentMethod(opt.id)} className="hidden" />
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${selected ? opt.bg : 'bg-gray-50'}`}>
                      <Icon className={`w-5 h-5 ${opt.color}`} />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-sm text-gray-900">{opt.label}</div>
                      <div className="text-gray-400 text-xs">{opt.subtitle}</div>
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selected ? `${opt.border} ${opt.bg}` : 'border-gray-300'}`}>
                      {selected && <div className={`w-2.5 h-2.5 rounded-full ${opt.color.replace('text-', 'bg-')}`} />}
                    </div>
                  </label>
                )
              })}
            </div>

            {paymentMethod !== 'cod' && (
              <div className="mt-4 flex items-center gap-2 bg-gray-50 rounded-xl p-3">
                <ShieldCheck className="w-4 h-4 text-green-600 shrink-0" />
                <p className="text-xs text-gray-500">Powered by <strong>Razorpay</strong> — 256-bit SSL encrypted, PCI DSS compliant</p>
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 space-y-2 text-sm">
            <h2 className="font-bold text-gray-900 mb-3">Order Summary</h2>
            {cart?.items.map((item: any) => (
              <div key={item.id} className="flex justify-between text-gray-600">
                <span>{item.product.name} × {item.quantity}</span>
                <span>₹{(item.product.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
            <hr className="my-2" />
            <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span></div>
            <div className="flex justify-between text-gray-600">
              <span>Delivery</span>
              <span className={deliveryFee === 0 ? 'text-green-600 font-semibold' : ''}>{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}</span>
            </div>
            <hr /><div className="flex justify-between font-bold text-base"><span>Total</span><span>₹{(subtotal + deliveryFee).toFixed(2)}</span></div>
          </div>
        </div>
      </main>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t z-40 shadow-xl">
        <div className="max-w-2xl mx-auto">
          <button onClick={handleCheckout} disabled={loading || !selectedAddress}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3.5 rounded-xl text-base disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
            {loading ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
            ) : (
              `${paymentMethod === 'cod' ? 'Place Order' : 'Pay Now'} • ₹${(subtotal + deliveryFee).toFixed(0)}`
            )}
          </button>
        </div>
      </div>
    </>
  )
}
