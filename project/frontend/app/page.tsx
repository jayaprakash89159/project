import Header from '@/components/layout/Header'
import HeroBanner from '@/components/home/HeroBanner'
import CategoryCarousel from '@/components/home/CategoryCarousel'
import FeaturedProducts from '@/components/home/FeaturedProducts'
import FloatingCart from '@/components/cart/FloatingCart'

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <Header />
      <HeroBanner />
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
        <CategoryCarousel />
        <FeaturedProducts />
      </div>
      <FloatingCart />
    </main>
  )
}
