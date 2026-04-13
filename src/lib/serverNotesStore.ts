// Store partagé (côté client) pour les notes du serveur.
// Permet à la vue Serveur d'écrire une note sur une commande,
// et à la vue Manager/Commandes de la lire en temps réel.

export type ServerNote = {
  id: string
  orderId: string
  tableLabel: string
  text: string
  author: string
  timestamp: Date
}

const notes: ServerNote[] = []
const listeners = new Set<() => void>()

export function addNote(note: Omit<ServerNote, 'id'>) {
  notes.unshift({ ...note, id: crypto.randomUUID() })
  listeners.forEach((fn) => fn())
}

export function getNotesForOrder(orderId: string): ServerNote[] {
  return notes.filter((n) => n.orderId === orderId)
}

export function getAllNotes(): ServerNote[] {
  return [...notes]
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
