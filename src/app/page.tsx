import Navbar from '@/components/landing/Navbar'
import Hero from '@/components/landing/Hero'
import HowItWorks from '@/components/landing/HowItWorks'
import Features from '@/components/landing/Features'
import Pricing from '@/components/landing/Pricing'
import DemoForm from '@/components/landing/DemoForm'
import Footer from '@/components/landing/Footer'

export default function LandingPage() {
  return (
    <main className="bg-white text-gray-900">
      <Navbar />
      <Hero />
      <HowItWorks />
      <Features />
      <Pricing />
      <DemoForm />
      <Footer />
    </main>
  )
}
