'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { QRCodeSVG } from 'qrcode.react'
import Header from '@/components/dashboard/shell/Header'

type TableEntry = {
  id: string
  name: string
  createdAt: string
}

function generateId() {
  return 'table-' + Math.random().toString(36).substring(2, 9)
}

function getMenuUrl(tableId: string) {
  if (typeof window === 'undefined') return `https://tableat.ma/menu/${tableId}`
  return `${window.location.origin}/menu/${tableId}`
}

// ── Composant carte table ────────────────────────────────────────────────────
function TableCard({
  table,
  onEdit,
  onDelete,
  onQR,
}: {
  table: TableEntry
  onEdit: (id: string, name: string) => void
  onDelete: (id: string) => void
  onQR: (table: TableEntry) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(table.name)

  const save = () => {
    const trimmed = draft.trim()
    if (trimmed && trimmed !== table.name) onEdit(table.id, trimmed)
    setEditing(false)
  }

  return (
    <div className="bg-white rounded-2xl border border-[#F0F1F3] p-4 flex flex-col gap-3 hover:border-[#C84B31]/25 hover:shadow-[0_4px_20px_rgba(200,75,49,0.08)] transition-all duration-200 group">

      {/* Nom */}
      <div className="flex items-center justify-between min-h-[28px]">
        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setDraft(table.name); setEditing(false) } }}
            onBlur={save}
            className="flex-1 text-base font-bold text-[#111828] border-b-2 border-[#C84B31] focus:outline-none bg-transparent mr-2"
          />
        ) : (
          <>
            <h3 className="text-base font-bold text-[#111828] truncate">{table.name}</h3>
            <button
              onClick={() => { setDraft(table.name); setEditing(true) }}
              className="opacity-0 group-hover:opacity-100 text-[#99A1AF] hover:text-[#111828] transition-all flex-shrink-0 ml-1 p-0.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* URL */}
      <p className="text-[10px] text-[#99A1AF] font-mono truncate bg-[#F7F8FA] rounded-lg px-2 py-1">
        /menu/<span className="text-[#C84B31]">{table.id}</span>
      </p>

      {/* QR miniature — cliquable */}
      <button
        onClick={() => onQR(table)}
        className="bg-[#F7F8FA] rounded-xl p-3 flex items-center justify-center hover:bg-[#F0F1F3] transition-colors cursor-pointer"
        title="Agrandir le QR code"
      >
        <QRCodeSVG
          value={getMenuUrl(table.id)}
          size={72}
          bgColor="transparent"
          fgColor="#111828"
          level="M"
        />
      </button>

      {/* Actions principales */}
      <div className="flex gap-2">
        <button
          onClick={() => onQR(table)}
          className="flex-1 text-xs font-semibold text-[#C84B31] bg-[#C84B31]/8 hover:bg-[#C84B31]/14 py-2 rounded-lg transition-colors"
        >
          QR Code
        </button>
        <a
          href={`/menu/${table.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 text-xs font-semibold text-[#111828] bg-[#F7F8FA] hover:bg-[#F0F1F3] py-2 rounded-lg transition-colors text-center"
        >
          Tester ↗
        </a>
      </div>

      {/* Supprimer */}
      <button
        onClick={() => onDelete(table.id)}
        className="text-[10px] text-[#99A1AF] hover:text-red-500 transition-colors text-center py-0.5"
      >
        Supprimer la table
      </button>
    </div>
  )
}

// ── Modal QR Code ────────────────────────────────────────────────────────────
function QRModal({ table, onClose }: { table: TableEntry; onClose: () => void }) {
  const url = getMenuUrl(table.id)
  const [copied, setCopied] = useState(false)

  const copyUrl = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadPDF = () => {
    const svgEl = document.getElementById(`qr-modal-${table.id}`) as SVGElement | null
    if (!svgEl) return

    const svgData = new XMLSerializer().serializeToString(svgEl)
    const svgBase64 = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)))

    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>QR Code — ${table.name}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #fff; display: flex; align-items: center; justify-content: center; min-height: 100vh; font-family: -apple-system, sans-serif; }
    .card { padding: 48px; text-align: center; border: 1px solid #eee; border-radius: 16px; }
    img { width: 280px; height: 280px; display: block; margin: 0 auto 24px; }
    h2 { font-size: 22px; font-weight: 700; color: #111828; margin-bottom: 6px; }
    p { font-size: 11px; color: #99A1AF; font-family: monospace; word-break: break-all; max-width: 300px; }
    .brand { margin-top: 20px; font-size: 10px; color: #ccc; letter-spacing: 0.1em; text-transform: uppercase; }
    @media print { body { min-height: auto; } .card { border: none; } }
  </style>
</head>
<body>
  <div class="card">
    <img src="${svgBase64}" alt="QR Code" />
    <h2>${table.name}</h2>
    <p>${url}</p>
    <p class="brand">Tableat</p>
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 300); }</script>
</body>
</html>`)
    printWindow.document.close()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl"
        style={{ animation: 'scaleIn 0.2s cubic-bezier(0.32,0.72,0,1)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F7F8FA] flex items-center justify-center text-[#99A1AF] hover:text-[#111828] transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <h3 className="text-lg font-bold text-[#111828] mb-0.5">{table.name}</h3>
        <p className="text-xs text-[#99A1AF] mb-5">
          Imprimez et collez ce QR sur la table physique · Le lien est permanent
        </p>

        {/* QR Code grand */}
        <div className="bg-white border-2 border-[#F0F1F3] rounded-2xl p-5 flex items-center justify-center mb-4">
          <QRCodeSVG
            id={`qr-modal-${table.id}`}
            value={url}
            size={220}
            bgColor="#ffffff"
            fgColor="#111828"
            level="H"
            marginSize={2}
          />
        </div>

        {/* URL */}
        <div className="bg-[#F7F8FA] rounded-xl px-3 py-2.5 flex items-center gap-2 mb-4">
          <p className="text-[11px] text-[#99A1AF] font-mono truncate flex-1">{url}</p>
          <button
            onClick={copyUrl}
            className={cn(
              'text-xs font-bold flex-shrink-0 transition-colors',
              copied ? 'text-green-500' : 'text-[#C84B31]'
            )}
          >
            {copied ? '✓ Copié' : 'Copier'}
          </button>
        </div>

        {/* Boutons */}
        <div className="flex gap-2">
          <button
            onClick={downloadPDF}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-sm font-semibold bg-[#111828] text-white hover:bg-[#1a2436] transition-colors active:scale-[0.98]"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Télécharger PDF
          </button>
          <a
            href={`/menu/${table.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-sm font-semibold bg-[#C84B31]/10 text-[#C84B31] hover:bg-[#C84B31]/18 transition-colors border border-[#C84B31]/20 active:scale-[0.98]"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            Tester
          </a>
        </div>
      </div>

      <style jsx global>{`
        @keyframes scaleIn {
          from { transform: scale(0.9); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  )
}

// ── Modal ajouter table ──────────────────────────────────────────────────────
function AddTableModal({ onClose, onAdd }: { onClose: () => void; onAdd: (name: string) => void }) {
  const [name, setName] = useState('')

  const submit = () => {
    if (!name.trim()) return
    onAdd(name.trim())
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl"
        style={{ animation: 'scaleIn 0.2s cubic-bezier(0.32,0.72,0,1)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-bold text-[#111828] mb-1">Nouvelle table</h3>
        <p className="text-xs text-[#99A1AF] mb-4">Un QR code permanent sera généré automatiquement.</p>

        <input
          autoFocus
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submit() }}
          placeholder="Terrasse 1, Table VIP, Bar…"
          className="w-full px-4 py-3 rounded-xl border border-[#F0F1F3] text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 placeholder-[#99A1AF]"
        />

        <div className="flex gap-2 mt-4">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-[#99A1AF] bg-[#F7F8FA] hover:bg-[#F0F1F3] transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={submit}
            disabled={!name.trim()}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#C84B31] hover:bg-[#a83a23] transition-colors disabled:opacity-40"
          >
            Créer la table
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Page principale ──────────────────────────────────────────────────────────
const DEFAULT_TABLES: TableEntry[] = Array.from({ length: 12 }, (_, i) => ({
  id: `table-${i + 1}`,
  name: `Table ${i + 1}`,
  createdAt: new Date().toISOString(),
}))

export default function TablesPage() {
  const router = useRouter()
  const [tables, setTables] = useState<TableEntry[]>([])
  const [loaded, setLoaded] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [qrTarget, setQrTarget] = useState<TableEntry | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  // Chargement depuis localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('tableat_tables')
      setTables(stored ? JSON.parse(stored) : DEFAULT_TABLES)
    } catch {
      setTables(DEFAULT_TABLES)
    }
    setLoaded(true)
  }, [])

  const persist = useCallback((next: TableEntry[]) => {
    setTables(next)
    localStorage.setItem('tableat_tables', JSON.stringify(next))
  }, [])

  const handleAdd = (name: string) => {
    persist([...tables, { id: generateId(), name, createdAt: new Date().toISOString() }])
  }

  const handleEdit = (id: string, name: string) => {
    persist(tables.map((t) => (t.id === id ? { ...t, name } : t)))
    // Met à jour la modal QR si ouverte sur cette table
    setQrTarget((prev) => prev?.id === id ? { ...prev, name } : prev)
  }

  const handleDelete = (id: string) => {
    const table = tables.find((t) => t.id === id)
    if (!table) return
    setDeleteConfirm(id)
  }

  const confirmDelete = () => {
    if (!deleteConfirm) return
    const next = tables.filter((t) => t.id !== deleteConfirm)
    persist(next)
    if (qrTarget?.id === deleteConfirm) setQrTarget(null)
    setDeleteConfirm(null)
  }

  if (!loaded) return null

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Tables & QR Codes"
        subtitle={`${tables.length} table${tables.length > 1 ? 's' : ''} · Chaque QR est lié à une URL permanente`}
        pendingAlerts={0}
      />

      <div className="flex-1 overflow-y-auto p-6 md:p-8">

        {/* Barre d'action */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div className="flex items-center gap-2">
            {/* Bouton retour */}
            <button
              onClick={() => router.push('/manager')}
              className="flex items-center gap-1.5 text-[#99A1AF] hover:text-[#111828] transition-colors text-sm font-medium flex-shrink-0"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="hidden sm:inline">Retour</span>
            </button>
            <div className="bg-[#C84B31]/10 rounded-xl px-3 py-2 flex items-center gap-2">
              <svg className="w-4 h-4 text-[#C84B31] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-xs text-[#C84B31] font-medium">
                Scannez un QR depuis un mobile pour tester la vue client
              </span>
            </div>
          </div>
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center justify-center gap-2 bg-[#C84B31] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#a83a23] transition-colors shadow-lg shadow-[#C84B31]/20 active:scale-[0.98] sm:flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Ajouter une table
          </button>
        </div>

        {/* Grille */}
        {tables.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 bg-[#F7F8FA] rounded-2xl flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
            </div>
            <p className="text-[#111828] font-semibold mb-1">Aucune table pour l'instant</p>
            <p className="text-sm text-[#99A1AF] mb-4">Créez votre première table pour générer son QR code.</p>
            <button
              onClick={() => setAddOpen(true)}
              className="bg-[#C84B31] text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#a83a23] transition-colors"
            >
              Ajouter une table
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {tables.map((table) => (
              <TableCard
                key={table.id}
                table={table}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onQR={setQrTarget}
              />
            ))}
            {/* Bouton ajouter inline */}
            <button
              onClick={() => setAddOpen(true)}
              className="bg-white rounded-2xl border-2 border-dashed border-[#F0F1F3] p-4 flex flex-col items-center justify-center gap-2 hover:border-[#C84B31]/30 hover:bg-[#FFF8F7] transition-all group min-h-[200px]"
            >
              <div className="w-10 h-10 rounded-full bg-[#F7F8FA] group-hover:bg-[#C84B31]/10 flex items-center justify-center transition-colors">
                <svg className="w-5 h-5 text-[#99A1AF] group-hover:text-[#C84B31] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <span className="text-xs font-semibold text-[#99A1AF] group-hover:text-[#C84B31] transition-colors">Ajouter</span>
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      {addOpen && <AddTableModal onClose={() => setAddOpen(false)} onAdd={handleAdd} />}
      {qrTarget && <QRModal table={qrTarget} onClose={() => setQrTarget(null)} />}

      {/* Modal confirmation suppression */}
      {deleteConfirm && (() => {
        const t = tables.find((x) => x.id === deleteConfirm)!
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4" onClick={() => setDeleteConfirm(null)}>
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
            <div
              className="relative bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h3 className="text-base font-bold text-[#111828] mb-1">Supprimer « {t.name} » ?</h3>
              <p className="text-sm text-[#99A1AF] mb-5">
                Le QR code collé sur cette table physique ne fonctionnera plus. Cette action est irréversible.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-[#99A1AF] bg-[#F7F8FA] hover:bg-[#F0F1F3] transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors"
                >
                  Supprimer
                </button>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
