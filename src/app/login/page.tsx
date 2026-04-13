'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('test@test.com')
  const [password, setPassword] = useState('yassir123')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (email === 'test@test.com' && password === 'yassir123') {
      setLoading(true)
      await new Promise((r) => setTimeout(r, 800))
      router.push('/manager')
    } else {
      setError('Email ou mot de passe incorrect.')
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="flex justify-center mb-10">
          <Link href="/">
            <Image src="/logo-dark.svg" alt="Tableat" width={130} height={36} priority />
          </Link>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-[0_4px_32px_rgba(17,24,40,0.08)] p-8">
          <h1 className="text-[#111828] text-2xl font-bold mb-1">Connexion</h1>
          <p className="text-[#99A1AF] text-sm mb-8">Accédez à votre espace restaurant</p>

          {/* Demo badge */}
          <div className="bg-[#F7F8FA] border border-[#99A1AF]/20 rounded-2xl px-4 py-3 mb-6 flex items-start gap-3">
            <span className="text-lg flex-shrink-0">🔑</span>
            <div>
              <p className="text-xs font-bold text-[#111828] mb-1">Compte de démonstration</p>
              <p className="text-xs text-[#99A1AF]">Email : <span className="font-mono text-[#111828]">test@test.com</span></p>
              <p className="text-xs text-[#99A1AF]">Mot de passe : <span className="font-mono text-[#111828]">yassir123</span></p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#111828] mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3.5 rounded-2xl text-sm text-[#111828] border border-[#99A1AF]/20 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 focus:border-[#C84B31]/40 bg-white transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#111828] mb-2">Mot de passe</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3.5 rounded-2xl text-sm text-[#111828] border border-[#99A1AF]/20 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 focus:border-[#C84B31]/40 bg-white transition-all"
                required
              />
            </div>

            {error && (
              <p className="text-[#C84B31] text-sm bg-[#C84B31]/10 px-4 py-3 rounded-xl">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-[#C84B31] text-white py-4 rounded-2xl font-bold text-sm shadow-lg shadow-[#C84B31]/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <>
                  Se connecter
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-[#99A1AF]/60 mt-8">Powered by Tableat</p>
      </div>
    </div>
  )
}
