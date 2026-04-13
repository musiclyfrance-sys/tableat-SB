'use client'
import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#F7F8FA]">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center">
          <Image src="/logo-dark.svg" alt="Tableat" width={120} height={33} priority />
        </Link>

        {/* Nav desktop */}
        <nav className="hidden md:flex items-center gap-8 text-sm text-[#99A1AF]">
          <a href="#comment-ca-marche" className="hover:text-[#111828] transition-colors">Comment ça marche</a>
          <a href="#fonctionnalites" className="hover:text-[#111828] transition-colors">Fonctionnalités</a>
          <a href="#tarifs" className="hover:text-[#111828] transition-colors">Tarifs</a>
        </nav>

        {/* CTA desktop */}
        <div className="hidden md:flex items-center gap-4">
          <Link href="/login" className="text-sm text-[#99A1AF] hover:text-[#111828] transition-colors">
            Connexion
          </Link>
          <a
            href="#demo"
            className="text-sm bg-[#C84B31] text-white px-5 py-2.5 rounded-lg hover:bg-[#a83a23] transition-colors font-medium"
          >
            Demander une démo
          </a>
        </div>

        {/* Burger mobile */}
        <button className="md:hidden p-2" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
          <div className="w-5 h-0.5 bg-[#111828] mb-1.5" />
          <div className="w-5 h-0.5 bg-[#111828] mb-1.5" />
          <div className="w-5 h-0.5 bg-[#111828]" />
        </button>
      </div>

      {/* Menu mobile */}
      {menuOpen && (
        <div className="md:hidden bg-white border-t border-[#F7F8FA] px-6 py-5 flex flex-col gap-4 text-sm">
          <a href="#comment-ca-marche" onClick={() => setMenuOpen(false)} className="text-[#99A1AF]">Comment ça marche</a>
          <a href="#fonctionnalites" onClick={() => setMenuOpen(false)} className="text-[#99A1AF]">Fonctionnalités</a>
          <a href="#tarifs" onClick={() => setMenuOpen(false)} className="text-[#99A1AF]">Tarifs</a>
          <hr className="border-[#F7F8FA]" />
          <Link href="/login" className="text-[#99A1AF]">Connexion</Link>
          <a
            href="#demo"
            onClick={() => setMenuOpen(false)}
            className="bg-[#C84B31] text-white text-center px-4 py-3 rounded-lg font-medium"
          >
            Demander une démo
          </a>
        </div>
      )}
    </header>
  )
}
