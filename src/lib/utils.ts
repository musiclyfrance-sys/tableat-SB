import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(amount: number) {
  return `${amount.toFixed(0)} MAD`
}

export function formatTimeAgo(date: string | Date) {
  const d = typeof date === 'string' ? new Date(date) : date
  const diff = Math.floor((Date.now() - d.getTime()) / 1000)
  if (diff < 60) return `${diff}s`
  if (diff < 3600) return `${Math.floor(diff / 60)} min`
  return `${Math.floor(diff / 3600)}h`
}

export const TABLE_STATUS = {
  libre:             { label: 'Libre',     color: 'bg-white/10 text-[#99A1AF]',        dot: 'bg-[#99A1AF]/40', border: 'border-white/10' },
  commande_en_cours: { label: 'En cours',  color: 'bg-green-500/20 text-green-400',    dot: 'bg-green-400',    border: 'border-green-500/30' },
  servi:             { label: 'À servir',  color: 'bg-orange-400/20 text-orange-400',  dot: 'bg-orange-400',   border: 'border-orange-400/30' },
  cash_a_encaisser:  { label: 'Cash',      color: 'bg-[#C84B31]/20 text-[#C84B31]',   dot: 'bg-[#C84B31]',    border: 'border-[#C84B31]/40' },
} as const

export const ORDER_STATUS = {
  pending:   { label: 'À valider',       color: 'text-amber-600',   bg: 'bg-amber-50 border border-amber-200' },
  confirmed: { label: 'Confirmée',       color: 'text-blue-500',    bg: 'bg-blue-50 border border-blue-100' },
  preparing: { label: 'En préparation',  color: 'text-orange-500',  bg: 'bg-orange-50 border border-orange-100' },
  ready:     { label: 'À servir',         color: 'text-orange-500',  bg: 'bg-orange-50 border border-orange-100' },
  delivered: { label: 'En cours',         color: 'text-green-600',   bg: 'bg-green-50 border border-green-100' },
  // Legacy aliases kept for any existing data that might use old statuses
  served:    { label: 'Servie',          color: 'text-[#99A1AF]',   bg: 'bg-[#F7F8FA]' },
  paid:      { label: 'Payée',           color: 'text-[#99A1AF]',   bg: 'bg-[#F7F8FA]' },
  // Write-off : table libérée manuellement avec addition impayée
  unpaid:    { label: '💸 Non payé',     color: 'text-red-600',     bg: 'bg-red-50 border border-red-200' },
} as const
