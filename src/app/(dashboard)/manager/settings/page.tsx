'use client'
import { useState, useRef, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'
import { updateManagerPasswordAction, updateManagerEmailAction, updateRestaurantProfileAction, uploadLogoAction, getRestaurantHoursAction, type RestaurantHours } from './actions'
import { useRestaurant } from '@/hooks/useRestaurant'

type Tab = 'profile' | 'appearance' | 'hours' | 'tables' | 'billing' | 'account'

// ── Popup "Changer de pack" ────────────────────────────────────────────────
function PackContactPopup({ packName, onClose }: { packName: string; onClose: () => void }) {
  return (
    <>
      <div className="fixed inset-0 bg-[#111828]/40 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-sm bg-white rounded-2xl z-50 shadow-2xl p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="w-10 h-10 bg-[#C84B31]/10 rounded-2xl flex items-center justify-center flex-shrink-0 mr-3">
            <svg className="w-5 h-5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-base font-bold text-[#111828]">Passer au Pack {packName}</h3>
            <p className="text-sm text-[#99A1AF] mt-1">
              Pour changer de pack, contactez notre équipe par email. Nous traitons les demandes sous 24h.
            </p>
          </div>
          <button onClick={onClose} className="ml-3 w-7 h-7 rounded-lg bg-[#F7F8FA] flex items-center justify-center hover:bg-[#99A1AF]/10 flex-shrink-0">
            <svg className="w-3.5 h-3.5 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="bg-[#F7F8FA] rounded-xl p-4 mb-5">
          <p className="text-xs text-[#99A1AF] mb-1">Contactez-nous à</p>
          <p className="text-sm font-bold text-[#111828]">help@tableat.ma</p>
          <p className="text-xs text-[#99A1AF] mt-2">Mentionnez le nom de votre restaurant et le pack souhaité.</p>
        </div>
        <a
          href={`mailto:help@tableat.ma?subject=Changement%20de%20pack%20Tableat&body=Bonjour%2C%0A%0AJe%20souhaite%20passer%20au%20Pack%20${encodeURIComponent(packName)}.%0A%0ANom%20du%20restaurant%20:%20%0AEmail%20du%20compte%20:%20%0A%0AMerci.`}
          className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#C84B31]/90 transition-colors"
          onClick={onClose}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          Envoyer un email
        </a>
      </div>
    </>
  )
}

function SettingsContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const initialTab = (searchParams.get('tab') as Tab) || 'profile'
  const [activeTab, setActiveTab] = useState<Tab>(initialTab)
  const { restaurant } = useRestaurant()

  // Profil
  const [restaurantName, setRestaurantName] = useState('Mon Restaurant')
  const [phone, setPhone] = useState('+212 6 XX XX XX XX')
  const [email, setEmail] = useState('contact@monrestaurant.ma')
  const [address, setAddress] = useState('Casablanca, Maroc')
  const [description, setDescription] = useState('Restaurant traditionnel marocain au cœur de Casablanca.')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [gmbUrl, setGmbUrl] = useState('')
  const [saved, setSaved] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // Réseaux sociaux
  const [instagram, setInstagram] = useState('')
  const [facebook, setFacebook] = useState('')
  const [linkedin, setLinkedin] = useState('')

  // Apparence
  const [primaryColor, setPrimaryColor] = useState('#C84B31')
  const [bgColor, setBgColor] = useState('#111828')

  // Fond page d'accueil client (Pack 3)
  const [bgType, setBgType] = useState<'color' | 'image'>('color')
  const [bgWelcomeColor, setBgWelcomeColor] = useState('#111828')
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null)
  const bgImageRef = useRef<HTMLInputElement>(null)

  // Compte — sécurité
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)

  // Pack popup
  const [packPopup, setPackPopup] = useState<string | null>(null)

  // ── Horaires (migration 012) ─────────────────────────────────────────────
  const [hours, setHours] = useState<RestaurantHours | null>(null)
  const [hoursLoading, setHoursLoading] = useState(false)
  const [hoursSaved, setHoursSaved] = useState(false)
  useEffect(() => {
    if (activeTab !== 'hours' || hours) return
    setHoursLoading(true)
    getRestaurantHoursAction()
      .then((h) => setHours(h))
      .finally(() => setHoursLoading(false))
  }, [activeTab, hours])

  const handleSaveHours = async () => {
    if (!hours) return
    // Validation : HH:MM
    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/
    if (!timeRegex.test(hours.openingTime) || !timeRegex.test(hours.closingTime)) {
      alert('Format d\'heure invalide. Utilisez HH:MM (ex : 10:00).')
      return
    }
    await updateRestaurantProfileAction({
      openingTime:        hours.openingTime,
      closingTime:        hours.closingTime,
      timezone:           hours.timezone,
      autoClosureEnabled: hours.autoClosureEnabled,
    })
    setHoursSaved(true)
    setTimeout(() => setHoursSaved(false), 2500)
  }

  // Texte explicatif pour la fermeture qui tombe après minuit
  const closesAfterMidnight = (() => {
    if (!hours) return false
    const [oh, om] = hours.openingTime.split(':').map(Number)
    const [ch, cm] = hours.closingTime.split(':').map(Number)
    return (ch * 60 + cm) <= (oh * 60 + om)
  })()

  // Chargement depuis Supabase (priorité) + localStorage (fallback)
  useEffect(() => {
    // Charge depuis Supabase d'abord (priorité)
    if (restaurant) {
      if (restaurant.name) setRestaurantName(restaurant.name)
    }
    // Complète avec localStorage pour les champs non encore en DB
    const logo = localStorage.getItem('tableat_restaurant_logo')
    if (logo) setLogoUrl(logo)
    const desc = localStorage.getItem('tableat_restaurant_description')
    if (desc) setDescription(desc)
    const gmb = localStorage.getItem('tableat_gmb_url')
    if (gmb) setGmbUrl(gmb)
    const ig = localStorage.getItem('tableat_social_instagram')
    if (ig) setInstagram(ig)
    const fb = localStorage.getItem('tableat_social_facebook')
    if (fb) setFacebook(fb)
    const li = localStorage.getItem('tableat_social_linkedin')
    if (li) setLinkedin(li)
    const bgT = localStorage.getItem('tableat_bg_type') as 'color' | 'image' | null
    if (bgT) setBgType(bgT)
    const bgV = localStorage.getItem('tableat_bg_value')
    if (bgV) {
      if (bgT === 'color') setBgWelcomeColor(bgV)
      else setBgImageUrl(bgV)
    }
  }, [restaurant])

  const handleSave = async () => {
    // Upload logo vers Supabase Storage si c'est un fichier local (base64 / blob)
    let finalLogoUrl = logoUrl
    if (logoUrl && logoUrl.startsWith('blob:') || (logoUrl && logoUrl.startsWith('data:'))) {
      // Convertir blob/data URL en File pour upload
      try {
        const blob = await fetch(logoUrl).then((r) => r.blob())
        const fd = new FormData()
        fd.append('file', blob, 'logo.jpg')
        const uploaded = await uploadLogoAction(fd)
        if (uploaded) finalLogoUrl = uploaded
      } catch { /* keep base64 as fallback */ }
    }

    // Normalise les URLs sociales (ajoute https:// si manquant)
    const normalizeUrl = (url: string) => {
      if (!url) return url
      return url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`
    }
    const igUrl = normalizeUrl(instagram)
    const fbUrl = normalizeUrl(facebook)
    const liUrl = normalizeUrl(linkedin)

    // Sauvegarde dans Supabase (nom, description, réseaux sociaux, logo_url)
    await updateRestaurantProfileAction({
      name: restaurantName,
      description,
      instagram: igUrl,
      facebook: fbUrl,
      linkedin: liUrl,
      logoUrl: finalLogoUrl ?? undefined,
      gmbUrl,
    })
    // Garde aussi localStorage pour refresh immédiat de la sidebar
    localStorage.setItem('tableat_restaurant_name', restaurantName)
    localStorage.setItem('tableat_restaurant_logo', finalLogoUrl || '')
    localStorage.setItem('tableat_restaurant_description', description)
    localStorage.setItem('tableat_gmb_url', gmbUrl)
    localStorage.setItem('tableat_social_instagram', igUrl)
    localStorage.setItem('tableat_social_facebook', fbUrl)
    localStorage.setItem('tableat_social_linkedin', liUrl)
    window.dispatchEvent(new CustomEvent('tableat:profile-update'))
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const handleSaveAppearance = async () => {
    const rawValue = bgType === 'color' ? bgWelcomeColor : (bgImageUrl || '')
    let finalValue = rawValue

    // Si c'est une image blob/base64, l'uploader vers Storage
    if (bgType === 'image' && rawValue && (rawValue.startsWith('blob:') || rawValue.startsWith('data:'))) {
      try {
        const blob = await fetch(rawValue).then((r) => r.blob())
        const fd = new FormData()
        fd.append('file', blob, 'bg.jpg')
        const uploaded = await uploadLogoAction(fd)
        if (uploaded) finalValue = uploaded
      } catch { /* keep original as fallback */ }
    }

    // Sauvegarde en DB
    await updateRestaurantProfileAction({ bgType, bgValue: finalValue })
    // Sauvegarde locale
    localStorage.setItem('tableat_bg_type', bgType)
    localStorage.setItem('tableat_bg_value', finalValue)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string
      setBgImageUrl(base64)
      setBgType('image')
    }
    reader.readAsDataURL(file)
  }

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string
      setLogoUrl(base64)
    }
    reader.readAsDataURL(file)
  }

  const handlePasswordUpdate = async () => {
    setPasswordError(null)
    if (!oldPassword) { setPasswordError('Entrez votre mot de passe actuel.'); return }
    if (newPassword.length < 8) { setPasswordError('Le nouveau mot de passe doit contenir au moins 8 caractères.'); return }
    if (newPassword !== confirmPassword) { setPasswordError('Les mots de passe ne correspondent pas.'); return }

    // Appel réel + sync vers admin
    const result = await updateManagerPasswordAction(newPassword)
    if (result.error) { setPasswordError(result.error); return }

    setSaved(true)
    setOldPassword(''); setNewPassword(''); setConfirmPassword('')
    setTimeout(() => setSaved(false), 2500)
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'profile', label: 'Profil' },
    { id: 'appearance', label: 'Apparence' },
    { id: 'hours', label: 'Horaires' },
    { id: 'tables', label: 'Tables & QR' },
    { id: 'billing', label: 'Facturation' },
    { id: 'account', label: 'Compte' },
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
                  'px-3 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap flex-shrink-0',
                  activeTab === tab.id
                    ? 'bg-[#111828] text-white shadow-sm'
                    : 'text-[#99A1AF] hover:text-[#111828] hover:bg-[#F7F8FA]'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── Profil ── */}
          {activeTab === 'profile' && (
            <div className="flex flex-col gap-5">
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
                      <button onClick={() => fileRef.current?.click()} className="px-4 py-2 rounded-lg bg-[#111828] text-white text-xs font-semibold hover:bg-[#1a2436] transition-colors">
                        Changer
                      </button>
                      {logoUrl && (
                        <button onClick={() => setLogoUrl(null)} className="px-4 py-2 rounded-lg bg-[#F7F8FA] text-[#99A1AF] text-xs font-semibold hover:bg-[#F0F1F3] transition-colors">
                          Supprimer
                        </button>
                      )}
                    </div>
                  </div>
                  <input ref={fileRef} type="file" accept="image/*,.svg" className="hidden" onChange={handleLogoUpload} />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-4">Informations du restaurant</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Nom du restaurant</label>
                    <input value={restaurantName} onChange={e => setRestaurantName(e.target.value)} className={inputClass}
                      placeholder="Mon Restaurant" />
                    <p className="text-[10px] text-[#99A1AF] mt-1">Ce nom s'affichera dans la sidebar à la place de "Mon Restaurant".</p>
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
                    <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} maxLength={200}
                      className={inputClass + ' resize-none'} />
                    <p className="text-[10px] text-[#99A1AF] mt-1 text-right">{description.length}/200</p>
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Lien Google My Business</label>
                    <input
                      value={gmbUrl}
                      onChange={e => setGmbUrl(e.target.value)}
                      type="url"
                      placeholder="https://g.page/r/..."
                      className={inputClass}
                    />
                    <p className="text-[10px] text-[#99A1AF] mt-1">
                      Une fois renseigné, un bloc «&nbsp;Donnez-nous un avis&nbsp;» avec notation 5 étoiles s'affiche sur la page de confirmation de paiement de vos clients.
                    </p>
                  </div>
                </div>
              </div>

              {/* Réseaux sociaux */}
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-1">Réseaux sociaux</h3>
                <p className="text-xs text-[#99A1AF] mb-4">Les icônes s'affichent sur la page d'accueil client uniquement si le lien est renseigné.</p>
                <div className="flex flex-col gap-3">
                  <div>
                    <label className={labelClass}>Instagram</label>
                    <input value={instagram} onChange={e => setInstagram(e.target.value)} type="url" placeholder="https://instagram.com/monrestaurant" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Facebook</label>
                    <input value={facebook} onChange={e => setFacebook(e.target.value)} type="url" placeholder="https://facebook.com/monrestaurant" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>LinkedIn</label>
                    <input value={linkedin} onChange={e => setLinkedin(e.target.value)} type="url" placeholder="https://linkedin.com/company/..." className={inputClass} />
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
                    <div className="flex gap-2 mb-3">
                      {['Entrées', 'Plats', 'Desserts'].map((cat, i) => (
                        <span key={cat} className={cn('px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap',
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
                  <p className="text-xs text-amber-700">La personnalisation des couleurs est disponible avec le <strong>Pack Signature</strong>. Contactez-nous pour upgrader.</p>
                </div>
              </div>

              {/* Fond page d'accueil client */}
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-base font-bold text-[#111828]">Fond de la page d'accueil client</h3>
                  <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Pack 3</span>
                </div>
                <p className="text-xs text-[#99A1AF] mb-4">Couleur unie ou photo d'ambiance derrière les boutons "Menu & Commander" et "Payer l'addition".</p>

                {/* Toggle couleur / image */}
                <div className="flex gap-2 mb-4">
                  <button
                    onClick={() => setBgType('color')}
                    className={cn('flex-1 py-2 rounded-xl text-xs font-semibold border transition-all',
                      bgType === 'color' ? 'bg-[#111828] text-white border-[#111828]' : 'bg-white text-[#99A1AF] border-[#F0F1F3]')}
                  >
                    🎨 Couleur unie
                  </button>
                  <button
                    onClick={() => setBgType('image')}
                    className={cn('flex-1 py-2 rounded-xl text-xs font-semibold border transition-all',
                      bgType === 'image' ? 'bg-[#111828] text-white border-[#111828]' : 'bg-white text-[#99A1AF] border-[#F0F1F3]')}
                  >
                    🖼️ Photo de fond
                  </button>
                </div>

                {bgType === 'color' ? (
                  <div className="flex items-center gap-3">
                    <input type="color" value={bgWelcomeColor} onChange={e => setBgWelcomeColor(e.target.value)}
                      className="w-12 h-10 rounded-xl border border-[#F0F1F3] cursor-pointer p-0.5 bg-white" />
                    <input value={bgWelcomeColor} onChange={e => setBgWelcomeColor(e.target.value)}
                      className={inputClass + ' flex-1'} placeholder="#111828" />
                  </div>
                ) : (
                  <div>
                    <div
                      onClick={() => bgImageRef.current?.click()}
                      className="w-full h-28 rounded-xl border-2 border-dashed border-[#99A1AF]/30 flex flex-col items-center justify-center cursor-pointer hover:border-[#C84B31]/40 transition-colors overflow-hidden"
                      style={bgImageUrl ? { backgroundImage: `url(${bgImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
                    >
                      {!bgImageUrl && (
                        <>
                          <svg className="w-6 h-6 text-[#99A1AF] mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <p className="text-xs text-[#99A1AF]">Cliquer pour choisir une photo</p>
                        </>
                      )}
                    </div>
                    <div className="mt-2 flex items-start gap-1.5">
                      <svg className="w-3.5 h-3.5 text-[#99A1AF] mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-[11px] text-[#99A1AF] leading-relaxed">
                        Taille recommandée : <strong className="text-[#111828]">1200 × 1600 px</strong> (portrait) · JPG ou PNG · max 5 MB.<br />
                        Choisissez une photo <strong className="text-[#111828]">sombre</strong> pour que les boutons restent lisibles — intérieur du restaurant, texture, ambiance.
                      </p>
                    </div>
                    {bgImageUrl && (
                      <button onClick={() => setBgImageUrl(null)} className="mt-2 text-xs text-[#99A1AF] hover:text-[#C84B31] transition-colors">
                        Supprimer la photo
                      </button>
                    )}
                    <input ref={bgImageRef} type="file" accept="image/*" className="hidden" onChange={handleBgImageUpload} />
                  </div>
                )}

                {/* Aperçu miniature */}
                <div className="mt-4 rounded-xl overflow-hidden border border-[#F0F1F3] h-20 flex items-center justify-center relative"
                  style={bgType === 'image' && bgImageUrl
                    ? { backgroundImage: `url(${bgImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                    : { backgroundColor: bgWelcomeColor }
                  }
                >
                  {bgType === 'image' && bgImageUrl && <div className="absolute inset-0 bg-black/40" />}
                  <div className="relative z-10 bg-white/90 rounded-xl px-4 py-2 text-xs font-bold text-[#111828]">Menu & Commander →</div>
                </div>
              </div>

              <button onClick={handleSaveAppearance} className={cn(
                'py-3.5 rounded-2xl font-bold text-sm transition-all',
                saved ? 'bg-green-500 text-white' : 'bg-[#C84B31] text-white hover:bg-[#a83a23]'
              )}>
                {saved ? '✓ Enregistré !' : 'Enregistrer'}
              </button>
            </div>
          )}

          {/* ── Horaires & clôture automatique (migration 012) ── */}
          {activeTab === 'hours' && (
            <div className="flex flex-col gap-5">
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-1">Horaires du restaurant</h3>
                <p className="text-sm text-[#99A1AF] mb-5">
                  Ces horaires servent à lancer automatiquement la <strong className="text-[#111828]">clôture de caisse</strong> chaque soir.
                  À l&apos;heure de fermeture, Tableat compare ce qui a été vendu et ce qui a été encaissé, et archive le rapport dans la comptabilité.
                </p>

                {hoursLoading || !hours ? (
                  <div className="py-10 flex items-center justify-center">
                    <svg className="animate-spin w-5 h-5 text-[#C84B31]" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                      <div>
                        <label className={labelClass}>Ouverture</label>
                        <input
                          type="time"
                          value={hours.openingTime}
                          onChange={(e) => setHours({ ...hours, openingTime: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Fermeture</label>
                        <input
                          type="time"
                          value={hours.closingTime}
                          onChange={(e) => setHours({ ...hours, closingTime: e.target.value })}
                          className={inputClass}
                        />
                        {closesAfterMidnight && (
                          <p className="text-[11px] text-amber-700 mt-1.5 leading-snug">
                            🌙 Fermeture après minuit : la clôture est lancée à <strong>{hours.closingTime}</strong> le lendemain et comptée sur la journée de service précédente.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mb-5">
                      <label className={labelClass}>Fuseau horaire</label>
                      <select
                        value={hours.timezone}
                        onChange={(e) => setHours({ ...hours, timezone: e.target.value })}
                        className={inputClass}
                      >
                        <option value="Africa/Casablanca">Maroc (Africa/Casablanca)</option>
                        <option value="Europe/Paris">France (Europe/Paris)</option>
                        <option value="Africa/Algiers">Algérie (Africa/Algiers)</option>
                        <option value="Africa/Tunis">Tunisie (Africa/Tunis)</option>
                        <option value="UTC">UTC</option>
                      </select>
                      <p className="text-[11px] text-[#99A1AF] mt-1.5">
                        Les horaires sont interprétés dans ce fuseau. Par défaut, le Maroc.
                      </p>
                    </div>

                    {/* Toggle auto-clôture */}
                    <div className="rounded-xl border border-[#F0F1F3] bg-[#F7F8FA]/50 p-4 flex items-start gap-3">
                      <button
                        role="switch"
                        aria-checked={hours.autoClosureEnabled}
                        onClick={() => setHours({ ...hours, autoClosureEnabled: !hours.autoClosureEnabled })}
                        className={cn(
                          'relative w-10 h-6 rounded-full flex-shrink-0 transition-colors',
                          hours.autoClosureEnabled ? 'bg-[#C84B31]' : 'bg-[#99A1AF]/40',
                        )}
                      >
                        <span className={cn(
                          'absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all',
                          hours.autoClosureEnabled ? 'left-[18px]' : 'left-0.5',
                        )} />
                      </button>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-[#111828]">Clôture automatique quotidienne</p>
                        <p className="text-xs text-[#99A1AF] mt-0.5 leading-relaxed">
                          Chaque matin après la fermeture, Tableat archive le rapport de caisse du service de la veille (cash, carte, total, écart éventuel). Il est consultable dans l&apos;onglet Comptabilité.
                          Si vous désactivez, aucun rapport n&apos;est généré automatiquement.
                        </p>
                      </div>
                    </div>

                    {hours.lastAutoClosureAt && (
                      <div className="mt-4 bg-green-50 border border-green-200/60 rounded-xl px-4 py-3 flex items-start gap-2.5">
                        <span className="text-base flex-shrink-0">✅</span>
                        <p className="text-xs text-green-800">
                          Dernière clôture automatique :{' '}
                          <strong>{new Date(hours.lastAutoClosureAt).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</strong>
                        </p>
                      </div>
                    )}

                    <button
                      onClick={handleSaveHours}
                      className={cn(
                        'mt-5 w-full py-3.5 rounded-2xl font-bold text-sm transition-all',
                        hoursSaved ? 'bg-green-500 text-white' : 'bg-[#C84B31] text-white hover:bg-[#a83a23]'
                      )}
                    >
                      {hoursSaved ? '✓ Horaires enregistrés !' : 'Enregistrer les horaires'}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ── Tables & QR ── */}
          {activeTab === 'tables' && (
            <div className="flex flex-col gap-5">
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-1">Tables & QR codes</h3>
                <p className="text-sm text-[#99A1AF] mb-6">
                  Gérez vos tables, générez et téléchargez vos QR codes à coller sur les tables physiques.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  {[
                    { icon: '📲', label: 'QR par table', desc: 'Un QR code unique et permanent par table.' },
                    { icon: '🖨️', label: 'Export PDF', desc: 'Téléchargez le QR en haute qualité pour impression.' },
                    { icon: '🔗', label: 'Lien de test', desc: 'Testez directement le menu client depuis le QR.' },
                  ].map((f) => (
                    <div key={f.label} className="bg-[#F7F8FA] rounded-xl p-4">
                      <span className="text-2xl">{f.icon}</span>
                      <p className="text-sm font-bold text-[#111828] mt-2">{f.label}</p>
                      <p className="text-xs text-[#99A1AF] mt-1">{f.desc}</p>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => router.push('/manager/tables')}
                  className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl bg-[#111828] text-white text-sm font-semibold hover:bg-[#1a2436] transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                  </svg>
                  Gérer mes tables & QR codes
                </button>
              </div>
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
                    { name: 'Essentiel', price: '349', tables: 'Tables illimitées', dishes: 'Plats illimités', current: false },
                    { name: 'Business', price: '899', tables: 'Tables illimitées', dishes: 'Plats illimités', current: true },
                    { name: 'Signature', price: '1499', tables: 'Tables illimitées', dishes: 'Installation incluse', current: false },
                  ].map((pack) => (
                    <div key={pack.name} className={cn(
                      'rounded-xl p-4 border transition-all',
                      pack.current ? 'border-[#C84B31] bg-[#C84B31]/5' : 'border-[#F0F1F3]'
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
                        <button
                          onClick={() => setPackPopup(pack.name)}
                          className="w-full mt-3 py-2 rounded-lg bg-[#111828] text-white text-xs font-semibold hover:bg-[#1a2436] transition-colors"
                        >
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

              {/* Résilier — dans Facturation */}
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

          {/* ── Compte ── */}
          {activeTab === 'account' && (
            <div className="flex flex-col gap-5">
              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-1">Email de connexion</h3>
                <p className="text-sm text-[#99A1AF] mb-4">Mettez à jour l'adresse email de votre compte.</p>
                <div>
                  <label className={labelClass}>Nouvel email</label>
                  <input
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    type="email"
                    className={inputClass}
                    placeholder="nouveau@email.com"
                  />
                </div>
                <button onClick={async () => {
                  if (!email) return
                  const result = await updateManagerEmailAction(email)
                  if (result.error) { alert(result.error); return }
                  setSaved(true); setTimeout(() => setSaved(false), 2500)
                }} className={cn(
                  'mt-4 w-full py-3 rounded-xl font-bold text-sm transition-all',
                  saved ? 'bg-green-500 text-white' : 'bg-[#111828] text-white hover:bg-[#1a2436]'
                )}>
                  {saved ? '✓ Mis à jour !' : 'Mettre à jour l\'email'}
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6">
                <h3 className="text-base font-bold text-[#111828] mb-1">Changer le mot de passe</h3>
                <p className="text-sm text-[#99A1AF] mb-4">Entrez votre mot de passe actuel pour définir un nouveau.</p>
                <div className="flex flex-col gap-3">
                  <div>
                    <label className={labelClass}>Mot de passe actuel</label>
                    <input
                      type="password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      placeholder="••••••••"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Nouveau mot de passe</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 8 caractères"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Confirmer le nouveau mot de passe</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className={inputClass}
                    />
                  </div>
                  {passwordError && (
                    <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
                      <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                      </svg>
                      <p className="text-xs text-red-600">{passwordError}</p>
                    </div>
                  )}
                </div>
                <button
                  onClick={handlePasswordUpdate}
                  className={cn(
                    'mt-4 w-full py-3 rounded-xl font-bold text-sm transition-all',
                    saved ? 'bg-green-500 text-white' : 'bg-[#111828] text-white hover:bg-[#1a2436]'
                  )}
                >
                  {saved ? '✓ Mot de passe mis à jour !' : 'Mettre à jour le mot de passe'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Popup changement de pack */}
      {packPopup && (
        <PackContactPopup packName={packPopup} onClose={() => setPackPopup(null)} />
      )}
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
