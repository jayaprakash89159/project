'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Zap, Clock, Shield } from 'lucide-react'

const banners = [
  { title: 'Groceries in 10 Minutes', subtitle: 'Fresh produce at your door', bg: 'from-green-600 to-green-800', emoji: '🥬' },
  { title: 'Snacks & Beverages', subtitle: 'Your favourite brands, instantly', bg: 'from-orange-500 to-red-600', emoji: '🍫' },
  { title: 'Fresh Fruits', subtitle: 'Farm fresh goodness', bg: 'from-yellow-500 to-orange-500', emoji: '🍎' },
]

export default function HeroBanner() {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setCurrent((c) => (c + 1) % banners.length), 4000)
    return () => clearInterval(t)
  }, [])

  const b = banners[current]

  return (
    <div className="space-y-4">
      <div className={`bg-gradient-to-r ${b.bg} text-white relative overflow-hidden`}>
        <div className="max-w-7xl mx-auto px-4 py-10 flex items-center justify-between">
          <div className="space-y-2">
            <div className="bg-white/20 text-xs font-semibold px-3 py-1 rounded-full w-fit">⚡ Superfast Delivery</div>
            <h1 className="text-3xl sm:text-4xl font-bold">{b.title}</h1>
            <p className="text-white/80">{b.subtitle}</p>
            <Link href="/products" className="mt-4 bg-white text-green-700 font-bold px-6 py-3 rounded-xl inline-block hover:bg-gray-50">
              Shop Now →
            </Link>
          </div>
          <div className="text-8xl hidden sm:block">{b.emoji}</div>
        </div>
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
          {banners.map((_, i) => (
            <button key={i} onClick={() => setCurrent(i)}
              className={`rounded-full transition-all ${i === current ? 'bg-white w-6 h-2' : 'bg-white/50 w-2 h-2'}`} />
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 grid grid-cols-3 gap-4">
        {[
          { icon: <Zap className="w-5 h-5" />, title: '10 Min Delivery', color: 'bg-yellow-50 text-yellow-700' },
          { icon: <Clock className="w-5 h-5" />, title: '24/7 Service', color: 'bg-blue-50 text-blue-700' },
          { icon: <Shield className="w-5 h-5" />, title: 'Quality Assured', color: 'bg-green-50 text-green-700' },
        ].map((c) => (
          <div key={c.title} className={`${c.color} rounded-2xl p-4 flex items-center gap-3`}>
            {c.icon}
            <span className="font-semibold text-sm hidden sm:block">{c.title}</span>
            <span className="font-semibold text-xs sm:hidden">{c.title}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
