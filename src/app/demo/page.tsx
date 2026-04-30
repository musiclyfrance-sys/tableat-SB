import type { Metadata } from 'next'
import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import ScrollRevealInit from '@/components/landing/ScrollRevealInit'
import DemoForm from '@/components/landing/DemoForm'

export const metadata: Metadata = {
  title: 'Demander une démo gratuite · Tableat',
  description:
    'Voyez Tableat en action. Démo personnalisée en 30 minutes pour votre restaurant au Maroc. Sans engagement.',
  alternates: { canonical: 'https://tableat.ma/demo' },
}

export default function DemoPage() {
  return (
    <>
      <ScrollRevealInit />
      <Navbar />
      <main className="pt-16">
        <DemoForm />
      </main>
      <Footer />
    </>
  )
}
