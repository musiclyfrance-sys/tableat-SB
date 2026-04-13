'use client'
import { useState } from 'react'
import Link from 'next/link'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="text-xl font-bold tracking-tight text-gray-900">
          tableat
        </Link>

        {/* Nav desktop */}
        <nav className="hidden md:flex items-center gap-8 text-sm text-gray-600">
          <a href="#comment-ca-marche" className="hover:text-gray-900 transition-colors">Comment ça marche</a>
          <a href="#fonctionnalites" className="hover:text-gray-900 transition-colors">Fonctionnalités</a>
          <a href="#tarifs" className="hover:text-gray-900 transition-colors">Tarifs</a>
        </nav>

        {/* CTA desktop */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/login"
            className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
          >
            Connexion
          </Link>
          <a
            href="#demo"
            className="text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
          >
            Demander une démo
          </a>
        </div>

        {/* Burger mobile */}
        <button
          className="md:hidden p-2"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Menu"
        >
          <div className="w-5 h-0.5 bg-gray-900 mb-1" />
          <div className="w-5 h-0.5 bg-gray-900 mb-1" />
          <div className="w-5 h-0.5 bg-gray-900" />
        </button>
      </div>

      {/* Menu mobile */}
      {menuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 px-6 py-4 flex flex-col gap-4 text-sm">
          <a href="#comment-ca-marche" onClick={() => setMenuOpen(false)} className="text-gray-600">Comment ça marche</a>
          <a href="#fonctionnalites" onClick={() => setMenuOpen(false)} className="text-gray-600">Fonctionnalités</a>
          <a href="#tarifs" onClick={() => setMenuOpen(false)} className="text-gray-600">Tarifs</a>
          <hr className="border-gray-100" />
          <Link href="/login" className="text-gray-600">Connexion</Link>
          <a
            href="#demo"
            onClick={() => setMenuOpen(false)}
            className="bg-gray-900 text-white text-center px-4 py-2.5 rounded-lg"
          >
            Demander une démo
          </a>
        </div>
      )}
    </header>
  )
}
