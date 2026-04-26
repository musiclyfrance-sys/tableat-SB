import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://tableat.ma'

  return [
    { url: base,                                             priority: 1.0, changeFrequency: 'weekly',  lastModified: new Date() },
    { url: `${base}/fonctionnalites`,                        priority: 0.9, changeFrequency: 'monthly', lastModified: new Date() },
    { url: `${base}/tarifs`,                                 priority: 0.9, changeFrequency: 'monthly', lastModified: new Date() },
    { url: `${base}/demo`,                                   priority: 0.8, changeFrequency: 'monthly', lastModified: new Date() },
    { url: `${base}/a-propos`,                               priority: 0.7, changeFrequency: 'monthly', lastModified: new Date() },
    { url: `${base}/blog`,                                   priority: 0.6, changeFrequency: 'weekly',  lastModified: new Date() },
    { url: `${base}/contact`,                                priority: 0.5, changeFrequency: 'yearly',  lastModified: new Date() },
    { url: `${base}/cgv`,                                    priority: 0.2, changeFrequency: 'yearly',  lastModified: new Date() },
    { url: `${base}/mentions-legales`,                       priority: 0.2, changeFrequency: 'yearly',  lastModified: new Date() },
    { url: `${base}/politique-de-confidentialite`,           priority: 0.2, changeFrequency: 'yearly',  lastModified: new Date() },
  ]
}
