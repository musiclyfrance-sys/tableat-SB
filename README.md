# Tableat

> Le menu QR et système de commande à table pour les restaurants marocains.

## Stack
- Next.js 14 4 4 4 4 (App Router) + TypeScript + Tailwind CSS
- Supabase (base de données + auth + temps réel)
- Vercel (hébergement)

## Structure
- `src/app/(client)` → Interface client (scan QR → menu → commande → paiement)
- `src/app/(dashboard)/manager` → Vue Manager
- `src/app/(dashboard)/serveur` → Vue Serveur
- `src/app/(dashboard)/cuisine` → Vue Cuisine

## Lancer le projet en local
```bash
npm run dev
```
Puis ouvre http://localhost:3000
