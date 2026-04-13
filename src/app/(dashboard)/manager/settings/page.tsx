'use client'
import { useState, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'

type Tab = 'profile' | 'appearance' | 'billing' | 'account'

function SettingsContent() {
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get('tab') as Tab) || 'profile'
  const [activeTab, setActiveTab] = useState<Tab>(initialTab)

  // Profile state
  const [restaurantName, setRestaurantName] = useState('Mon Restaurant')
  const [phone, setPhone] = useState('+212 6 XX XX XX XX')
  const [email, setEmail] = useState('contact@monrestaurant.ma')
  const [address, setAddress] = useState('Casablanca, Maroc')
  const [description, setDescription] = useState('Restaurant traditionnel marocain au cœur de Casablanca.')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Appearance state
  const [primaryColor, setPrimaryColor] = useState('#C84B31')
  const [bgColor, setBgColor] = useState('#111828')

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setLogoUrl(url)
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'profile',
      label: 'Profil',
      icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
    },
    {
      id: 'appearance',
      label: 'Apparence',
      icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>,
    },
    {
      id: 'billing',
      label: 'Facturation',
      icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>,
    },
    {
      id: 'account',
      label: 'Compte',
      icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
    },
  ]

  const inputClass = 'w-full px-4 py-3 rounded-xl border border-[#F0F1F3] text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white placeholder-[#99A1AF]'
  const labelClass = 'block text-xs font-semibold text-[#99A1AF] uppercase tracking-wide mb-1.5'

  return (
    <div className="flex flex-col h-full">
      <Header title="Paramètres" subtitle="Gérez votre profil, apparence et facturation" />

      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-3xl mx-auto">

          {/* Tabs */}
          <div className="flex gap-1 bg-white rounded-2xl p-1 border border-[#F0F1F3] mb-6 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap flex-shrink-0',
                  activeTab === tab.id
                    ? 'bg-[#111828] text-white shadow-sm'
                    : 'text-[#99A1AF] hover:text-[#111828] hover:bg-[#F7F8FA]'
                )}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── Profil ── */}
          {activeTab === 'profile' && (
            <div className="flex flex-col gap-5">

              {/* Logo */}
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-4">Logo & identité</h3>
                <div className="flex items-center gap-5">
                  <div
                    className="w-20 h-20 rounded-2xl bg-[#F7F8FA] border-2 border-dashed border-[#99A1AF]/30 flex items-center justify-center overflow-hidden cursor-pointer hover:border-[#C84B31]/40 transition-colors flex-shrink-0"
                    onClick={() => fileRef.current?.click()}
                  >
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
                    ) : (
                      <div className="text-center">
                        <svg className="w-6 h-6 text-[#99A1AF] mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <p className="text-[9px] text-[#99A1AF]">Logo</p>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#111828] mb-1">Photo de profil / Logo</p>
                    <p className="text-xs text-[#99A1AF] mb-3">PNG, JPG ou SVG · max 5MB · carré recommandé</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => fileRef.current?.click()}
                        className="px-4 py-2 rounded-lg bg-[#111828] text-white text-xs font-semibold hover:bg-[#1a2436] transition-colors"
                      >
                        Changer
                      </button>
                      {logoUrl && (
                        <button
                          onClick={() => setLogoUrl(null)}
                          className="px-4 py-2 rounded-lg bg-[#F7F8FA] text-[#99A1AF] text-xs font-semibold hover:bg-[#F0F1F3] transition-colors"
                        >
                          Supprimer
                        </button>
                      )}
                    </div>
                  </div>
                  <input ref={fileRef} type="file" accept="image/*,.svg" className="hidden" onChange={handleLogoUpload} />
                </div>
              </div>

              {/* Infos */}
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-4">Informations du restaurant</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Nom du restaurant</label>
                    <input value={restaurantName} onChange={e => setRestaurantName(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Téléphone</label>
                    <input value={phone} onChange={e => setPhone(e.target.value)} type="tel" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Email de contact</label>
                    <input value={email} onChange={e => setEmail(e.target.value)} type="email" className={inputClass} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Adresse</label>
                    <input value={address} onChange={e => setAddress(e.target.value)} className={inputClass} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Description (visible par les clients)</label>
                    <textarea
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      rows={3}
                      maxLength={200}
                      className={inputClass + ' resize-none'}
                    />
                    <p className="text-[10px] text-[#99A1AF] mt-1 text-right">{description.length}/200</p>
                  </div>
                </div>
              </div>

              <button onClick={handleSave} className={cn(
                'py-3.5 rounded-2xl font-bold text-sm transition-all',
                saved ? 'bg-green-500 text-white' : 'bg-[#C84B31] text-white hover:bg-[#a83a23]'
              )}>
                {saved ? '✓ Enregistré !' : 'Enregistrer les modifications'}
              </button>
            </div>
          )}

          {/* ── Apparence ── */}
          {activeTab === 'appearance' && (
            <div className="flex flex-col gap-5">
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-1">Charte graphique client</h3>
                <p className="text-sm text-[#99A1AF] mb-5">Ces couleurs sont appliquées sur l'interface vue par vos clients (Pack 3).</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className={labelClass}>Couleur principale (CTA, accents)</label>
                    <div className="flex items-center gap-3">
                      <input type="color" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)}
                        className="w-12 h-10 rounded-xl border border-[#F0F1F3] cursor-pointer p-0.5 bg-white" />
                      <input value={primaryColor} onChange={e => setPrimaryColor(e.target.value)}
                        className={inputClass + ' flex-1'} placeholder="#C84B31" />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Couleur de fond (header)</label>
                    <div className="flex items-center gap-3">
                      <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)}
                        className="w-12 h-10 rounded-xl border border-[#F0F1F3] cursor-pointer p-0.5 bg-white" />
                      <input value={bgColor} onChange={e => setBgColor(e.target.value)}
                        className={inputClass + ' flex-1'} placeholder="#111828" />
                    </div>
                  </div>
                </div>

                {/* Aperçu */}
                <div className="rounded-xl overflow-hidden border border-[#F0F1F3]">
                  <div className="px-4 py-3 flex items-center justify-between" style={{ background: bgColor }}>
                    <div>
                      <p className="text-white/60 text-xs">Bonjour, Ahmed 👋</p>
                      <p className="text-white font-bold text-sm">{restaurantName}</p>
                    </div>
                    <div className="rounded-full px-3 py-1.5 text-xs font-medium text-white border border-white/20 bg-white/10">Appeler le serveur</div>
                  </div>
                  <div className="bg-[#F7F8FA] p-3">
                    <div className="flex gap-2 mb-3 overflow-x-auto">
                      {['Entrées', 'Plats', 'Desserts'].map((cat, i) => (
                        <span key={cat} className={cn('px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex-shrink-0',
                          i === 0 ? 'bg-white text-[#111828]' : 'text-white/60 border border-white/20'
                        )} style={i !== 0 ? { background: bgColor } : {}}>
                          {cat}
                        </span>
                      ))}
                    </div>
                    <div className="bg-white rounded-xl p-3 flex items-center gap-3">
                      <div className="w-14 h-14 rounded-lg flex-shrink-0 flex items-center justify-center text-2xl" style={{ background: primaryColor + '20' }}>🥗</div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-[#111828]">Harira</p>
                        <p className="text-base font-black text-[#111828]">35 MAD</p>
                      </div>
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white" style={{ background: primaryColor }}>+</div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 bg-amber-50 border border-amber-200/60 rounded-xl px-4 py-3 flex items-start gap-2.5">
                  <span className="text-base flex-shrink-0">⭐</span>
                  <p className="text-xs text-amber-700">La personnalisation des couleurs est disponible avec le <strong>Pack 3 — Premium</strong>. Contactez-nous pour upgrader.</p>
                </div>
              </div>

              <button onClick={handleSave} className={cn(
                'py-3.5 rounded-2xl font-bold text-sm transition-all',
                saved ? 'bg-green-500 text-white' : 'bg-[#C84B31] text-white hover:bg-[#a83a23]'
              )}>
                {saved ? '✓ Enregistré !' : 'Enregistrer'}
              </button>
            </div>
          )}

          {/* ── Facturation ── */}
          {activeTab === 'billing' && (
            <div className="flex flex-col gap-5">

              {/* Pack actuel */}
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-base font-bold text-[#111828]">Pack actuel</h3>
                    <p className="text-sm text-[#99A1AF]">Votre abonnement en cours</p>
                  </div>
                  <span className="bg-[#C84B31]/10 text-[#C84B31] text-xs font-bold px-3 py-1.5 rounded-full border border-[#C84B31]/20">Essai gratuit</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { name: 'Essentiel', price: '299', tables: '15 tables', dishes: '60 plats', current: false },
                    { name: 'Business', price: '699', tables: 'Tables illimitées', dishes: 'Plats illimités', current: true },
                    { name: 'Premium', price: '899', tables: 'Tables illimitées', dishes: 'Setup inclus', current: false },
                  ].map((pack) => (
                    <div key={pack.name} className={cn(
                      'rounded-xl p-4 border transition-all',
                      pack.current ? 'border-[#C84B31] bg-[#C84B31]/5' : 'border-[#F0F1F3] hover:border-[#99A1AF]/30'
                    )}>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-bold text-[#111828]">{pack.name}</p>
                        {pack.current && <span className="text-[10px] font-bold text-[#C84B31] bg-[#C84B31]/10 px-2 py-0.5 rounded-full">Actif</span>}
                      </div>
                      <p className="text-2xl font-black text-[#111828]">{pack.price}<span className="text-sm font-medium text-[#99A1AF]"> MAD/mois</span></p>
                      <div className="mt-3 flex flex-col gap-1">
                        <p className="text-xs text-[#99A1AF]">✓ {pack.tables}</p>
                        <p className="text-xs text-[#99A1AF]">✓ {pack.dishes}</p>
                      </div>
                      {!pack.current && (
                        <button className="w-full mt-3 py-2 rounded-lg bg-[#111828] text-white text-xs font-semibold hover:bg-[#1a2436] transition-colors">
                          Passer à ce pack
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* CMI */}
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-1">Paiement en ligne — CMI</h3>
                <p className="text-sm text-[#99A1AF] mb-4">Acceptez les paiements par carte bancaire directement depuis la table. Disponible en Pack 2+.</p>
                <div className="bg-[#F7F8FA] rounded-xl px-4 py-4 flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111828]">Centre Monétique Interbancaire (CMI)</p>
                    <p className="text-xs text-[#99A1AF]">Disponible prochainement — V2 du produit</p>
                  </div>
                </div>
                <button className="w-full py-3 rounded-xl border border-[#99A1AF]/30 text-sm font-semibold text-[#99A1AF] cursor-not-allowed" disabled>
                  Bientôt disponible
                </button>
              </div>
            </div>
          )}

          {/* ── Compte ── */}
          {activeTab === 'account' && (
            <div className="flex flex-col gap-5">
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-1">Informations de connexion</h3>
                <p className="text-sm text-[#99A1AF] mb-4">Email et mot de passe de votre espace restaurant.</p>
                <div className="flex flex-col gap-3">
                  <div>
                    <label className={labelClass}>Email</label>
                    <input defaultValue="test@test.com" type="email" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Nouveau mot de passe</label>
                    <input type="password" placeholder="••••••••" className={inputClass} />
                  </div>
                </div>
                <button onClick={handleSave} className={cn(
                  'mt-4 w-full py-3 rounded-xl font-bold text-sm transition-all',
                  saved ? 'bg-green-500 text-white' : 'bg-[#111828] text-white hover:bg-[#1a2436]'
                )}>
                  {saved ? '✓ Mis à jour !' : 'Mettre à jour'}
                </button>
              </div>

              {/* Résiliation */}
              <div className="bg-white rounded-2xl border border-red-100 p-6">
                <h3 className="text-base font-bold text-red-600 mb-1">Résilier mon abonnement</h3>
                <p className="text-sm text-[#99A1AF] mb-4">
                  Un préavis d'un mois est requis. Envoyez un email à{' '}
                  <a href="mailto:help@tableat.ma" className="text-[#C84B31] font-semibold">help@tableat.ma</a>
                  {' '}depuis votre adresse enregistrée en mentionnant le nom de votre restaurant.
                </p>
                <a
                  href="mailto:help@tableat.ma?subject=Résiliation%20abonnement%20Tableat&body=Bonjour%2C%0A%0AJe%20souhaite%20résilier%20mon%20abonnement%20Tableat%20avec%20un%20préavis%20d'un%20mois.%0A%0ANom%20du%20restaurant%20:%20%0AEmail%20du%20compte%20:%20%0A%0AMerci."
                  className="flex items-center gap-2 justify-center w-full py-3 rounded-xl border border-red-200 text-red-500 text-sm font-semibold hover:bg-red-50 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  Envoyer un email de résiliation
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-full"><div className="w-6 h-6 border-2 border-[#C84B31] border-t-transparent rounded-full animate-spin" /></div>}>
      <SettingsContent />
    </Suspense>
  )
}
