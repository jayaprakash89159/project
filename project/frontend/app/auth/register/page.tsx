'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Zap } from 'lucide-react'
import { useAuthStore } from '@/store/auth'
import toast from 'react-hot-toast'

export default function RegisterPage() {
  const router = useRouter()
  const { register, isLoading } = useAuthStore()
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', password: '', password_confirm: '' })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.password_confirm) { toast.error('Passwords do not match'); return }
    try {
      await register(form)
      toast.success('Account created!')
      router.push('/')
    } catch (err: any) {
      const errors = err.response?.data
      if (errors) {
        const first = Object.values(errors)[0]
        toast.error(Array.isArray(first) ? (first[0] as string) : String(first))
      } else {
        toast.error('Registration failed')
      }
    }
  }

  const f = (k: string) => ({
    value: (form as any)[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }),
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
        <div className="flex flex-col items-center mb-6">
          <div className="bg-green-600 rounded-2xl p-3 mb-3"><Zap className="w-8 h-8 text-white" /></div>
          <h1 className="text-2xl font-bold text-gray-900">Create Account</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input required {...f('first_name')} placeholder="John"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input required {...f('last_name')} placeholder="Doe"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
          </div>

          {[
            { label: 'Email', key: 'email', type: 'email', placeholder: 'you@example.com' },
            { label: 'Phone', key: 'phone', type: 'tel', placeholder: '+91 9876543210' },
            { label: 'Password', key: 'password', type: 'password', placeholder: 'Min. 8 characters' },
            { label: 'Confirm Password', key: 'password_confirm', type: 'password', placeholder: 'Re-enter password' },
          ].map(({ label, key, type, placeholder }) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input required={key !== 'phone'} type={type} {...f(key)} placeholder={placeholder}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
            </div>
          ))}

          <button type="submit" disabled={isLoading}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60">
            {isLoading ? 'Creating...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-gray-500 text-sm mt-4">
          Already have an account?{' '}
          <Link href="/auth/login" className="text-green-600 font-semibold">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
