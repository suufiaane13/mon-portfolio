import { useEffect } from 'react'
import { siteConfig } from '@/data/site'
import { usePortfolioContent } from '@/hooks/PortfolioContentProvider'
import { useTranslation } from '@/i18n/LanguageProvider'

interface SeoHeadProps {
  title?: string
  description?: string
  path?: string
  image?: string
}

function toAbsoluteUrl(baseUrl: string, pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl
  const normalizedBase = baseUrl.replace(/\/+$/, '')
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`
  return `${normalizedBase}${normalizedPath}`
}

export function SeoHead({ title, description, path, image }: SeoHeadProps = {}) {
  const { t, locale } = useTranslation()
  const { content } = usePortfolioContent()
  const { profile, socialLinks } = content

  const pageTitle = title ?? t.meta.title
  const pageDescription = description ?? t.meta.description
  const pageUrl = path ? toAbsoluteUrl(siteConfig.url, path) : siteConfig.url
  const pageImage = toAbsoluteUrl(siteConfig.url, image ?? siteConfig.ogImage)

  useEffect(() => {
    document.title = pageTitle

    const setMeta = (name: string, content: string, property = false) => {
      const attr = property ? 'property' : 'name'
      let element = document.querySelector(`meta[${attr}="${name}"]`)
      if (!element) {
        element = document.createElement('meta')
        element.setAttribute(attr, name)
        document.head.appendChild(element)
      }
      element.setAttribute('content', content)
    }

    setMeta('description', pageDescription)
    setMeta('keywords', t.meta.keywords.join(', '))
    setMeta('author', profile.name)
    setMeta('robots', 'index, follow')

    setMeta('og:title', pageTitle, true)
    setMeta('og:description', pageDescription, true)
    setMeta('og:type', 'website', true)
    setMeta('og:locale', t.meta.locale, true)
    setMeta('og:url', pageUrl, true)
    setMeta('og:image', pageImage, true)
    setMeta('og:site_name', t.meta.siteName, true)

    setMeta('twitter:card', 'summary_large_image')
    setMeta('twitter:title', pageTitle)
    setMeta('twitter:description', pageDescription)
    setMeta('twitter:image', pageImage)

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = pageUrl

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Person',
          name: profile.name,
          jobTitle: profile.title,
          url: siteConfig.url,
          image: toAbsoluteUrl(siteConfig.url, profile.avatarUrl),
          logo: toAbsoluteUrl(siteConfig.url, profile.logoUrl),
          email: profile.email,
          sameAs: socialLinks.map((link) => link.href),
          knowsAbout: [
            'React',
            'TypeScript',
            'Node.js',
            'UI/UX Design',
            'Tailwind CSS',
          ],
        },
        {
          '@type': 'WebSite',
          name: t.meta.title,
          url: siteConfig.url,
          description: t.meta.description,
          inLanguage: t.meta.inLanguage,
          publisher: {
            '@type': 'Person',
            name: profile.name,
            logo: {
              '@type': 'ImageObject',
              url: toAbsoluteUrl(siteConfig.url, profile.logoUrl),
            },
          },
        },
      ],
    }

    let script = document.getElementById('json-ld') as HTMLScriptElement | null
    if (!script) {
      script = document.createElement('script')
      script.id = 'json-ld'
      script.type = 'application/ld+json'
      document.head.appendChild(script)
    }
    script.textContent = JSON.stringify(jsonLd)
  }, [pageTitle, pageDescription, pageUrl, pageImage, t, locale, profile, socialLinks])

  return null
}
