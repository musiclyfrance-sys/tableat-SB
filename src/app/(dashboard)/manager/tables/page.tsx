'use client'
import { useState, useRef, useCallback } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import Header from '@/components/dashboard/shell/Header'
import { useRestaurant } from '@/hooks/useRestaurant'
import { useRealtimeTables } from '@/hooks/useRealtimeTables'
import type { Table } from '@/hooks/useRealtimeTables'
import { createTableAction, renameTableAction, deleteTableAction } from './actions'

// ── URL QR code ──────────────────────────────────────────────────────────────
function getQrUrl(slug: string, qrToken: string) {
  return `https://${slug}.tableat.ma/table/${qrToken}`
}

// ── Carte table ──────────────────────────────────────────────────────────────
function TableCard({
  table, slug, onRename, onDelete, onQR,
}: {
  table: Table
  slug: string
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  onQR: (table: Table) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft]     = useState(table.name)
  const qrUrl = getQrUrl(slug, table.qr_token)

  const save = () => {
    const trimmed = draft.trim()
    if (trimmed && trimmed !== table.name) onRename(table.id, trimmed)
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
            onKeyDown={(e) => {
              if (e.key === 'Enter') save()
              if (e.key === 'Escape') { setDraft(table.name); setEditing(false) }
            }}
            onBlur={save}
            className="flex-1 text-base font-bold text-[#111828] border-b-2 border-[#C84B31] focus:outline-none bg-transparent mr-2"
          />
        ) : (
          <>
            <h3 className="text-base font-bold text-[#111828] truncate">{table.name}</h3>
            <button
              onClick={() => { setDraft(table.name); setEditing(true) }}
              className="opacity-0 group-hover:opacity-100 text-[#99A1AF] hover:text-[#111828] transition-all ml-1 p-0.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* URL courte */}
      <p className="text-[10px] text-[#99A1AF] font-mono truncate bg-[#F7F8FA] rounded-lg px-2 py-1">
        {slug}.tableat.ma/table/<span className="text-[#C84B31]">{table.qr_token.slice(0, 8)}…</span>
      </p>

      {/* QR miniature */}
      <button
        onClick={() => onQR(table)}
        className="bg-[#F7F8FA] rounded-xl p-3 flex items-center justify-center hover:bg-[#F0F1F3] transition-colors cursor-pointer"
        title="Agrandir le QR code"
      >
        <QRCodeSVG value={qrUrl} size={72} bgColor="transparent" fgColor="#111828" level="M" />
      </button>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={() => onQR(table)}
          className="flex-1 text-xs font-semibold text-[#C84B31] bg-[#C84B31]/8 hover:bg-[#C84B31]/14 py-2 rounded-lg transition-colors"
        >
          QR Code
        </button>
        <button
          onClick={() => onDelete(table.id)}
          className="w-8 flex items-center justify-center text-[#99A1AF] hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  )
}

// ── Modal QR agrandi + téléchargement ────────────────────────────────────────
function QRModal({ table, slug, onClose }: { table: Table; slug: string; onClose: () => void }) {
  const qrUrl  = getQrUrl(slug, table.qr_token)
  const svgRef = useRef<SVGSVGElement>(null)

  const download = useCallback(() => {
    if (!svgRef.current) return
    const svg    = svgRef.current
    const xml    = new XMLSerializer().serializeToString(svg)
    const blob   = new Blob([xml], { type: 'image/svg+xml' })
    const url    = URL.createObjectURL(blob)
    const a      = document.createElement('a')
    a.href       = url
    a.download   = `qr-${table.name.toLowerCase().replace(/\s+/g, '-')}.svg`
    a.click()
    URL.revokeObjectURL(url)
  }, [table.name])

  const downloadPng = useCallback(() => {
    if (!svgRef.current) return
    const svg    = svgRef.current
    const xml    = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    canvas.width  = 600
    canvas.height = 700
    const ctx    = canvas.getContext('2d')!
    const img    = new Image()
    img.onload   = () => {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, 600, 700)
      ctx.drawImage(img, 50, 50, 500, 500)
      // Nom de la table
      ctx.fillStyle = '#111828'
      ctx.font      = 'bold 32px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(table.name, 300, 610)
      ctx.font      = '18px sans-serif'
      ctx.fillStyle = '#99A1AF'
      ctx.fillText('Scanner pour commander', 300, 650)
      const a    = document.createElement('a')
      a.download = `qr-${table.name.toLowerCase().replace(/\s+/g, '-')}.png`
      a.href     = canvas.toDataURL('image/png')
      a.click()
    }
    img.src = 'data:image/svg+xml;base64,' + btoa(xml)
  }, [table.name])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl flex flex-col items-center gap-6">
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-xl bg-[#F7F8FA] hover:bg-[#F0F1F3] text-[#99A1AF]">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div>
          <h3 className="text-xl font-black text-[#111828] text-center">{table.name}</h3>
          <p className="text-xs text-[#99A1AF] text-center mt-1 font-mono">{slug}.tableat.ma</p>
        </div>

        <div className="bg-[#F7F8FA] rounded-2xl p-6">
          <QRCodeSVG
            ref={svgRef as any}
            value={qrUrl}
            size={220}
            bgColor="#F7F8FA"
            fgColor="#111828"
            level="H"
            includeMargin={false}
          />
        </div>

        <p className="text-xs text-[#99A1AF] text-center px-4 leading-relaxed">
          Ce QR code redirige vers le menu du restaurant.<br />
          Colle-le sur la table <strong className="text-[#111828]">{table.name}</strong>.
        </p>

        <div className="flex gap-3 w-full">
          <button
            onClick={downloadPng}
            className="flex-1 bg-[#111828] text-white py-3 rounded-2xl text-sm font-bold hover:bg-[#1a2436] transition-colors"
          >
            ↓ PNG (impression)
          </button>
          <button
            onClick={download}
            className="flex-1 border border-[#F0F1F3] text-[#111828] py-3 rounded-2xl text-sm font-semibold hover:bg-[#F7F8FA] transition-colors"
          >
            ↓ SVG
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Page principale ──────────────────────────────────────────────────────────
export default function TablesPage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''
  const slug         = restaurant?.slug ?? ''

  const { tables, loading: loadingTables, refetch } = useRealtimeTables(restaurantId)

  const [newName, setNewName]     = useState('')
  const [creating, setCreating]   = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [qrTable,  setQrTable]    = useState<Table | null>(null)
  const [deleteId, setDeleteId]   = useState<string | null>(null)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setCreating(true)
    setCreateError(null)
    const result = await createTableAction(newName.trim())
    if (result.error) {
      setCreateError(result.error)
    } else {
      setNewName('')
      refetch()
    }
    setCreating(false)
  }

  const handleRename = async (id: string, name: string) => {
    await renameTableAction(id, name)
    refetch()
  }

  const handleDelete = async (id: string) => {
    if (deleteId === id) {
      await deleteTableAction(id)
      setDeleteId(null)
      refetch()
    } else {
      setDeleteId(id)
      setTimeout(() => setDeleteId(null), 3000)
    }
  }

  const isLoading = loadingRest || loadingTables

  return (
    <div className="flex flex-col h-full">
      <Header title="Tables & QR Codes" subtitle="Gérez vos tables et générez les QR codes à imprimer" />

      <div className="flex-1 overflow-y-auto p-6 md:p-8">
        <div className="max-w-5xl mx-auto">

          {/* Créer une table */}
          <div className="bg-white rounded-2xl border border-[#F0F1F3] p-6 mb-8">
            <h2 className="text-base font-bold text-[#111828] mb-4">Ajouter une table</h2>
            <form onSubmit={handleCreate} className="flex gap-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => { setNewName(e.target.value); setCreateError(null) }}
                placeholder="Ex: Table 1, Bar, Terrasse..."
                className="flex-1 px-4 py-3 rounded-xl border border-[#F0F1F3] text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 placeholder-[#99A1AF]"
              />
              <button
                type="submit"
                disabled={creating || !newName.trim()}
                className="px-6 py-3 bg-[#C84B31] text-white rounded-xl text-sm font-bold hover:bg-[#b04229] disabled:opacity-40 transition-colors flex items-center gap-2"
              >
                {creating ? (
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                )}
                Ajouter
              </button>
            </form>
            {createError && (
              <p className="mt-3 text-sm text-red-500 bg-red-50 rounded-xl px-4 py-2.5">
                ⚠️ {createError}
              </p>
            )}
          </div>

          {/* État de chargement */}
          {isLoading && (
            <div className="flex items-center justify-center py-20">
              <svg className="animate-spin w-6 h-6 text-[#C84B31]" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            </div>
          )}

          {/* Aucune table */}
          {!isLoading && tables.length === 0 && (
            <div className="bg-white rounded-2xl border border-[#F0F1F3] p-12 text-center">
              <div className="w-14 h-14 bg-[#F7F8FA] rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M3 14h18M10 3v18M14 3v18" />
                </svg>
              </div>
              <p className="text-[#111828] font-semibold mb-1">Aucune table créée</p>
              <p className="text-sm text-[#99A1AF]">Commence par ajouter ta première table ci-dessus.</p>
            </div>
          )}

          {/* Grille des tables */}
          {!isLoading && tables.length > 0 && (
            <>
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-[#99A1AF]">
                  <span className="font-semibold text-[#111828]">{tables.length}</span> table{tables.length > 1 ? 's' : ''} · Clique sur une carte pour voir son QR code
                </p>
                <p className="text-xs text-[#99A1AF]">Maintiens sur la corbeille pour confirmer la suppression</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {tables.map((table) => (
                  <div key={table.id} className="relative">
                    {deleteId === table.id && (
                      <div className="absolute inset-0 z-10 bg-red-50 border-2 border-red-200 rounded-2xl flex flex-col items-center justify-center gap-2 p-3">
                        <p className="text-xs text-red-600 font-semibold text-center">Confirmer la suppression ?</p>
                        <div className="flex gap-2">
                          <button onClick={() => handleDelete(table.id)}
                            className="px-3 py-1.5 bg-red-500 text-white text-xs font-bold rounded-lg">Oui</button>
                          <button onClick={() => setDeleteId(null)}
                            className="px-3 py-1.5 bg-white text-[#99A1AF] text-xs rounded-lg border">Non</button>
                        </div>
                      </div>
                    )}
                    <TableCard
                      table={table}
                      slug={slug}
                      onRename={handleRename}
                      onDelete={handleDelete}
                      onQR={setQrTable}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal QR */}
      {qrTable && (
        <QRModal table={qrTable} slug={slug} onClose={() => setQrTable(null)} />
      )}
    </div>
  )
}
