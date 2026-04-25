'use client'
import { useState, useCallback, useEffect, useRef } from 'react'
import type { Lang } from '@/lib/menuTranslations'
import WelcomeScreen from '@/components/menu/WelcomeScreen'
import IdentifyForm from '@/components/menu/IdentifyForm'
import MenuView from '@/components/menu/MenuView'
import type { CartItem } from '@/components/menu/MenuView'
import CartSheet from '@/components/menu/CartSheet'
import PaymentView from '@/components/menu/PaymentView'
import ConfirmationView from '@/components/menu/ConfirmationView'
import SectionPickerView from '@/components/menu/SectionPickerView'
import { createClient } from '@/lib/supabase/client'
import {
  createSession, createOrder, createServerCall, getTableOrders, getTableOrdersForTracking,
  type OrderWithItems, type Restaurant as RestaurantType,
} from '@/lib/supabase/queries'

// NB : 'tracking' a été fusionné avec 'confirmation' (avril 2026). Après paiement
// cash, le client atterrit directement sur la page de confirmation (reçu +
// avis Google), et un suivi par plat s'affiche en tête si la cuisine prépare
// encore. Avant, il passait par une page transitoire "Restez à table" qui
// pouvait rester coincée si les plats n'étaient jamais marqués "servis" côté
// serveur (bouton "Marquer comme servie" dans le dashboard).
type Step = 'welcome' | 'identify' | 'sectionPicker' | 'menu' | 'payment' | 'confirmation'

// ── Overlay animé "Commande envoyée" ─────────────────────────────────────────
function OrderSentOverlay({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const [visible, setVisible] = useState(false)
  // Ref vers onDone : évite que le polling (qui re-render le parent toutes les
  // 2s) ne relance les timers en boucle et bloque l'overlay.
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone
  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true), 50)
    const t2 = setTimeout(() => { setVisible(false); setTimeout(() => onDoneRef.current(), 350) }, 2600)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])
  return (
    <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#111828]/92 backdrop-blur-sm transition-opacity duration-350 ${visible ? 'opacity-100' : 'opacity-0'}`}>
      <div className={`flex flex-col items-center gap-4 transition-all duration-500 ${visible ? 'scale-100 translate-y-0' : 'scale-75 translate-y-10'}`}>
        <div className="w-20 h-20 bg-[#C84B31] rounded-full flex items-center justify-center shadow-2xl shadow-[#C84B31]/40">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div className="text-center px-6">
          <h2 className="text-white text-2xl font-bold">
            {lang === 'fr' ? 'Commande envoyée !' : lang === 'ar' ? 'تم إرسال الطلب !' : 'Order sent!'}
          </h2>
          <p className="text-white/60 text-sm mt-1">
            {lang === 'fr' ? 'La cuisine s\'en occupe 🍳' : lang === 'ar' ? 'المطبخ يعمل على طلبك 🍳' : 'The kitchen is on it 🍳'}
          </p>
        </div>
        <div className="flex gap-1.5 mt-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface Props {
  restaurantId: string
  tableId: string
  qrToken: string
  restaurant: RestaurantType
  initialMenu: any[]
}

export default function MenuClient({ restaurantId, tableId, qrToken, restaurant, initialMenu }: Props) {
  // ── State principal ────────────────────────────────────────────────────────
  const [step, setStep] = useState<Step>('welcome')
  const [lang, setLang] = useState<Lang>('fr')
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [cart, setCart] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [showOrderSent, setShowOrderSent] = useState(false)
  const [confirmedOrders, setConfirmedOrders] = useState<OrderWithItems[]>([])
  // Commandes de la table encore en cours affichées en tête de la page de
  // confirmation (paiement cash anticipé, cuisine pas finie). Vide = rien à
  // suivre → ConfirmationView classique. Mis à jour via polling + realtime.
  const [pendingTableOrders, setPendingTableOrders] = useState<OrderWithItems[]>([])
  // Section choisie sur l'écran SectionPicker (après saisie prénom, nouvelles sessions uniquement).
  // Passée en prop à MenuView pour auto-activer cet onglet au montage.
  const [selectedSectionId, setSelectedSectionId] = useState<string | undefined>(undefined)

  // ── Paramètres restaurant (depuis la BDD, plus localStorage) ───────────────
  const restaurantName = restaurant.name
  const restaurantLogo = restaurant.logo_url
  const restaurantDesc = restaurant.description_fr ?? ''
  const gmbUrl         = restaurant.google_my_business_url ?? ''
  const bgConfig       = restaurant.bg_type && restaurant.bg_value
    ? { type: restaurant.bg_type as 'color' | 'image', value: restaurant.bg_value }
    : { type: 'color' as const, value: '#111828' }
  const social = {
    instagram: restaurant.social_instagram ?? undefined,
    facebook:  restaurant.social_facebook  ?? undefined,
    linkedin:  restaurant.social_linkedin  ?? undefined,
  }

  // ── Session localStorage (pour reprendre après fermeture) ──────────────────
  const sessionLocalKey = `tableat_session_${qrToken}`

  useEffect(() => {
    const stored = localStorage.getItem(sessionLocalKey)
    if (!stored) return
    let parsed: any
    try {
      parsed = JSON.parse(stored)
    } catch { return }
    if (!parsed?.sessionId || !parsed?.customerName) return

    const s = parsed
    const restoreState = () => {
      setCustomerName(s.customerName)
      setCustomerEmail(s.customerEmail)
      setSessionId(s.sessionId)
      setLang(s.lang || 'fr')
    }

    // Valider que la session existe encore en DB
    const sb = createClient()
    Promise.resolve(
      sb.from('sessions')
        .select('id, status')
        .eq('id', s.sessionId)
        .eq('status', 'active')
        .maybeSingle()
    ).then(({ data: sessionData }) => {
      if (!sessionData) {
        // Session périmée ou supprimée → clear localStorage et repartir de zéro
        localStorage.removeItem(sessionLocalKey)
        return
      }
      // Session valide → restaurer l'état
      restoreState()
      getTableOrders(tableId).then((orders) => {
        if (orders.length > 0) setStep('welcome')
      })
    }).catch(() => {
      // En cas d'erreur réseau, restaurer quand même (optimiste)
      restoreState()
    })
  }, []) // eslint-disable-line

  const saveLocal = useCallback((updates: object) => {
    const current = (() => { try { return JSON.parse(localStorage.getItem(sessionLocalKey) || '{}') } catch { return {} } })()
    localStorage.setItem(sessionLocalKey, JSON.stringify({ ...current, ...updates }))
  }, [sessionLocalKey])

  const clearLocal = useCallback(() => {
    localStorage.removeItem(sessionLocalKey)
  }, [sessionLocalKey])

  // ── Vérifier si table a des commandes non payées (pour "Payer l'addition") ─
  const [hasUnpaidOrders, setHasUnpaidOrders] = useState(false)

  useEffect(() => {
    getTableOrders(tableId).then((orders) => {
      setHasUnpaidOrders(orders.length > 0)
      // Populer confirmedOrders dès le chargement — évite que le bouton "Payer"
      // disparaisse si realtime rate un event (ex : passage pending → confirmed)
      setConfirmedOrders(orders)
    }).catch(() => {})
  }, [tableId])

  // ── Refetch périodique de sécurité (au cas où realtime rate un event) ──────
  // Supabase Realtime rate parfois les events UPDATE/DELETE quand un filtre
  // est posé → on refait un fetch toutes les 2s sur les steps critiques.
  //
  // Deux cas traités :
  //  - step 'menu' : on rafraîchit les commandes pour que la bannière "prêt à
  //    payer" et le tracker compact restent à jour.
  //  - step 'confirmation' : on rafraîchit les commandes de la table en
  //    attente de livraison pour que le tracker en tête de page disparaisse
  //    dès que tous les plats sont servis (paiement cash anticipé).
  useEffect(() => {
    if (step !== 'menu' && step !== 'confirmation') return
    const interval = setInterval(() => {
      if (step === 'confirmation') {
        getTableOrdersForTracking(tableId).then((orders) => {
          // On ne garde que les commandes avec au moins un plat pas encore livré.
          // Les commandes 100% livrées n'ont plus d'intérêt dans le tracker.
          const stillActive = orders.filter((o: any) =>
            (o.order_items ?? []).some((i: any) =>
              ['pending', 'confirmed', 'preparing', 'ready'].includes(i.status ?? '')
            )
          )
          setPendingTableOrders(stillActive)
        }).catch(() => {})
      } else {
        getTableOrders(tableId).then((orders) => {
          setHasUnpaidOrders(orders.length > 0)
          setConfirmedOrders(orders)
        }).catch(() => {})
      }
    }, 2000)
    return () => clearInterval(interval)
  }, [step, tableId])

  // ── Realtime : écouter les commandes de la table ───────────────────────────
  const realtimeRef = useRef<any>(null)
  const stepRef     = useRef<Step>('welcome')
  stepRef.current   = step  // toujours à jour sans recréer le channel

  useEffect(() => {
    const sb = createClient()
    const channel = sb
      .channel(`table-orders-${tableId}`)
      // Pas de filtre sur table_id : les events DELETE/UPDATE de Supabase
      // Realtime rateint avec un filtre (sauf si REPLICA IDENTITY FULL).
      // On filtre côté client via getTableOrders().
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'orders',
      }, () => {
        if (stepRef.current === 'confirmation') {
          // Page de confirmation : on suit les plats de la table pour le
          // tracker en tête de page (paiement cash anticipé). Pas de filtre
          // session car elle peut être fermée à ce stade.
          getTableOrdersForTracking(tableId).then((orders) => {
            const stillActive = orders.filter((o: any) =>
              (o.order_items ?? []).some((i: any) =>
                ['pending', 'confirmed', 'preparing', 'ready'].includes(i.status ?? '')
              )
            )
            setPendingTableOrders(stillActive)
          })
        } else {
          getTableOrders(tableId).then((orders) => {
            setHasUnpaidOrders(orders.length > 0)
            setConfirmedOrders(orders)
          })
        }
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'order_items',
      }, () => {
        if (stepRef.current === 'confirmation') {
          getTableOrdersForTracking(tableId).then((orders) => {
            const stillActive = orders.filter((o: any) =>
              (o.order_items ?? []).some((i: any) =>
                ['pending', 'confirmed', 'preparing', 'ready'].includes(i.status ?? '')
              )
            )
            setPendingTableOrders(stillActive)
          })
        } else {
          getTableOrders(tableId).then((orders) => {
            setConfirmedOrders(orders)
            setHasUnpaidOrders(orders.some((o) => o.order_items.some((i: any) => !i.is_paid)))
          })
        }
      })
      // Écoute les changements de sessions (table libérée manuellement, etc.)
      // Pas de filtre : Supabase Realtime rate les UPDATE avec filtre.
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'sessions',
      }, () => {
        if (stepRef.current !== 'confirmation') {
          getTableOrders(tableId).then((orders) => {
            setHasUnpaidOrders(orders.length > 0)
            setConfirmedOrders(orders)
          })
        }
      })
      .subscribe()

    realtimeRef.current = channel
    return () => { sb.removeChannel(channel) }
  }, [tableId]) // eslint-disable-line

  // ── Identification ─────────────────────────────────────────────────────────
  // Email retiré de l'écran initial (friction inutile côté client peu digital).
  // Il sera collecté en option sur l'écran "Paiement confirmé" pour l'envoi facture.
  const handleIdentify = async (name: string) => {
    try {
      const session = await createSession({
        restaurantId,
        tableId,
        guestName: name,
        guestEmail: null,
        language: lang,
      })
      setCustomerName(name)
      setCustomerEmail('')
      setSessionId(session.id)
      saveLocal({ sessionId: session.id, customerName: name, customerEmail: '', lang })
      // Nouvelles sessions : passage par le SectionPicker plein écran.
      // Les sessions restaurées depuis localStorage (retour du welcome) vont
      // directement à 'menu' via le bouton "Voir le menu".
      setStep('sectionPicker')
    } catch (err) {
      console.error('Erreur création session:', err)
    }
  }

  // ── Envoi commande ─────────────────────────────────────────────────────────
  const handleConfirmOrder = useCallback(async () => {
    if (!sessionId || cart.length === 0) return
    try {
      await createOrder({
        restaurantId,
        sessionId,
        tableId,
        items: cart.map((i) => ({
          dishId: i.dish.id,
          dishName: i.dish.name,
          dishPrice: i.dish.price,       // prix de base du plat (sans extras)
          quantity: i.qty,
          note: i.note,
          modifiers: i.selectedModifiers.map((m) => ({
            groupId:    m.groupId,
            optionId:   m.optionId,
            groupName:  m.groupName,
            optionName: m.optionName,
            priceDelta: m.priceDelta,
          })),
        })),
      })
      setCart([])
      setShowOrderSent(true)
      setHasUnpaidOrders(true)
      // Recharger les commandes
      const orders = await getTableOrders(tableId)
      setConfirmedOrders(orders)
    } catch (err) {
      console.error('Erreur envoi commande:', err)
      throw err  // re-throw so CartSheet can show the error
    }
  }, [sessionId, cart, restaurantId, tableId])

  // ── Paiement confirmé ──────────────────────────────────────────────────────
  // Fusion avril 2026 : plus de page "tracking" transitoire. On va toujours
  // directement à 'confirmation'. Si la cuisine a encore des plats à préparer,
  // la ConfirmationView affichera un tracker par plat en tête de page. Sinon,
  // c'est la confirmation classique (reçu + avis Google).
  //
  // NB : on NE remet PAS setSessionId(null) ici — la ConfirmationView en a besoin
  // pour le flow "Recevoir la facture par mail" (appelle updateSessionEmailAction).
  // Le sessionId est nettoyé dans le onDone de la ConfirmationView (retour accueil).
  const handlePaymentConfirmed = useCallback(async (_allServed = false) => {
    clearLocal()

    // Charger en amont les commandes de la table encore en cours de prépa
    // pour que le tracker apparaisse au premier rendu (pas d'attente polling).
    try {
      const orders = await getTableOrdersForTracking(tableId)
      const stillActive = orders.filter((o: any) =>
        (o.order_items ?? []).some((i: any) =>
          ['pending', 'confirmed', 'preparing', 'ready'].includes(i.status ?? '')
        )
      )
      setPendingTableOrders(stillActive)
    } catch {
      setPendingTableOrders([])
    }

    setStep('confirmation')
  }, [clearLocal, tableId])

  // ── Validité de la session (Bug 4) ────────────────────────────────────────
  // Quand le manager libère la table manuellement, la session est fermée côté DB.
  // Sans ce check, le client peut continuer à passer des commandes avec une
  // session fermée → les commandes ne s'affichent plus dans le dashboard.
  // Ce check détecte la fermeture externe et réinitialise l'état client.
  useEffect(() => {
    // Garder hors des étapes de paiement/confirmation (qui ont leur propre logique)
    if (!sessionId || step === 'payment' || step === 'confirmation') return

    const checkValidity = async () => {
      try {
        const sb = createClient()
        const { data } = await (sb as any)
          .from('sessions')
          .select('status')
          .eq('id', sessionId)
          .maybeSingle()

        if (!data || data.status !== 'active') {
          // Session fermée extérieurement (table libérée par manager, ou paiement d'un compagnon)
          clearLocal()
          setSessionId(null)
          setHasUnpaidOrders(false)
          setConfirmedOrders([])
          // Retour à l'accueil pour que le client puisse se ré-identifier
          if (step === 'menu') setStep('welcome')
        }
      } catch { /* réseau — on réessaie au prochain tick */ }
    }

    // Vérification immédiate + toutes les 3 secondes
    checkValidity()
    const interval = setInterval(checkValidity, 3000)
    return () => clearInterval(interval)
  }, [sessionId, step, clearLocal]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Appel serveur ──────────────────────────────────────────────────────────
  const handleCallServer = useCallback(async (reason: 'call' | 'payment_cash' = 'call') => {
    if (!sessionId) return
    try {
      await createServerCall({ restaurantId, sessionId, tableId, reason, guestName: customerName })
    } catch (err) {
      console.error('Erreur appel serveur:', err)
    }
  }, [sessionId, restaurantId, tableId, customerName])

  // ── Retour vers paiement depuis welcome (session existante) ───────────────
  const handleGoToPay = useCallback(async () => {
    const orders = await getTableOrders(tableId)
    setConfirmedOrders(orders)
    if (sessionId) {
      setStep('payment')
    } else {
      setStep('identify')
    }
  }, [tableId, sessionId])

  // ── Menu (dérivé du menu serveur) ─────────────────────────────────────────
  // Filtre les catégories désactivées (is_active=false) pour ne pas les montrer
  // côté client (ni dans le SectionPicker, ni dans les tabs de MenuView).
  // Déclaré AVANT les returns pour être accessible au SectionPicker aussi.
  const menuCategories = initialMenu
    .filter((cat: any) => cat.is_active !== false)
    .map((cat: any) => ({
      id: cat.id,
      name: cat.name_fr,
      name_ar: cat.name_ar,
      name_en: cat.name_en,
      emoji: cat.emoji,
      // Photo de section (migration 013). null si pas d'image — SectionPicker
      // affiche alors un gradient terracotta en fallback.
      imageUrl: cat.image_url ?? null,
      dishes: cat.dishes.map((d: any) => ({
        id: d.id,
        name: d.name_fr,
        name_ar: d.name_ar,
        name_en: d.name_en,
        description: d.description_fr,
        description_ar: d.description_ar,
        description_en: d.description_en,
        price: d.price,
        photoUrl: d.image_url,
        tags: [
          ...(d.is_vegetarian ? ['vege'] : []),
          ...(d.is_spicy ? ['spicy'] : []),
        ],
        isNew: d.is_new,
        available: d.is_available,
        // Modifiers (migration 011). undefined si la migration n'a pas été passée
        // ou si le plat n'a pas de personnalisation — MenuView se comporte alors
        // comme avant (bouton + direct, pas de picker).
        modifierGroups: Array.isArray(d.dish_modifier_groups) && d.dish_modifier_groups.length > 0
          ? (d.dish_modifier_groups as any[]).map((g: any) => ({
              id: g.id,
              name: g.name_fr ?? '',
              subtitle: g.subtitle_fr ?? null,
              selectionMode: (g.selection_mode ?? 'single') as 'single' | 'multi',
              isRequired: !!g.is_required,
              minSelect: g.min_select ?? 0,
              maxSelect: g.max_select ?? null,
              options: ((g.dish_modifier_options ?? []) as any[]).map((o: any) => ({
                id: o.id,
                name: o.name_fr ?? '',
                priceDelta: Number(o.price_delta ?? 0),
                isAvailable: o.is_available !== false,
              })),
            }))
          : undefined,
      })),
    }))

  // ── Rendu ─────────────────────────────────────────────────────────────────

  if (step === 'welcome') {
    return (
      <div className="w-full min-h-[100dvh]">
        <WelcomeScreen
          restaurantName={restaurantName}
          restaurantLogo={restaurantLogo}
          restaurantDescription={restaurantDesc}
          background={bgConfig}
          social={social}
          hasUnpaidSession={hasUnpaidOrders}
          lang={lang}
          onLangChange={setLang}
          onStartOrder={() => {
            if (customerName && sessionId) {
              setStep('menu')
            } else {
              setStep('identify')
            }
          }}
          onGoToPay={handleGoToPay}
        />
      </div>
    )
  }

  if (step === 'identify') {
    return (
      <div className="w-full min-h-[100dvh]">
        <IdentifyForm
          lang={lang}
          restaurantName={restaurantName}
          onSubmit={handleIdentify}
          defaultName={customerName}
        />
      </div>
    )
  }

  if (step === 'sectionPicker') {
    return (
      <div className="w-full min-h-[100dvh]">
        <SectionPickerView
          categories={menuCategories.map((c) => ({
            id: c.id,
            name: c.name,
            name_ar: c.name_ar,
            name_en: c.name_en,
            imageUrl: c.imageUrl,
          }))}
          customerName={customerName}
          restaurantName={restaurantName}
          lang={lang}
          onSelect={(categoryId) => {
            setSelectedSectionId(categoryId)
            setStep('menu')
          }}
        />
      </div>
    )
  }

  if (step === 'payment') {
    return (
      <PaymentView
        cart={cart}
        tableOrders={confirmedOrders}
        lang={lang}
        customerName={customerName}
        customerEmail={customerEmail}
        sessionId={sessionId!}
        tableId={tableId}
        restaurantId={restaurantId}
        onBack={() => setStep('menu')}
        onConfirm={handlePaymentConfirmed}
      />
    )
  }

  if (step === 'confirmation') {
    return (
      <ConfirmationView
        lang={lang}
        customerName={customerName}
        customerEmail={customerEmail}
        sessionId={sessionId}
        pendingOrders={pendingTableOrders}
        onEmailSaved={(email) => {
          // Persiste le choix localement pour les sessions suivantes
          setCustomerEmail(email)
        }}
        gmbUrl={gmbUrl}
        onDone={() => {
          setCart([])
          setSessionId(null)
          setPendingTableOrders([])
          setStep('welcome')
        }}
      />
    )
  }

  // ── Menu ──────────────────────────────────────────────────────────────────
  return (
    <div className="w-full min-h-[100dvh]">
      <MenuView
        categories={menuCategories}
        initialSectionId={selectedSectionId}
        cart={cart}
        lang={lang}
        restaurantName={restaurantName}
        restaurantLogo={restaurantLogo ?? undefined}
        customerName={customerName}
        confirmedOrders={confirmedOrders}
        sessionId={sessionId}
        onCartChange={setCart}
        onOpenCart={() => setCartOpen(true)}
        onCallServer={() => handleCallServer('call')}
        onGoToPayment={async () => {
          const orders = await getTableOrders(tableId)
          setConfirmedOrders(orders)
          setStep('payment')
        }}
      />

      {cartOpen && (
        <CartSheet
          cart={cart}
          lang={lang}
          onClose={() => setCartOpen(false)}
          onCartChange={setCart}
          onConfirmOrder={async () => {
            await handleConfirmOrder()
            setCartOpen(false)
          }}
        />
      )}

      {showOrderSent && (
        <OrderSentOverlay
          lang={lang}
          onDone={() => setShowOrderSent(false)}
        />
      )}
    </div>
  )
}
