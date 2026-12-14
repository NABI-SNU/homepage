import type { Metadata } from 'next'

import { cn } from '@/utilities/ui'
import { Inter } from 'next/font/google'
import localFont from 'next/font/local'
import Script from 'next/script'
import React from 'react'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'

import { Footer } from '@/Footer/Component'
import { Header } from '@/Header/Component'
import { JsonLd } from '@/components/JsonLd'
import { Providers } from '@/providers'
import { graph, organizationNode, websiteNode } from '@/utilities/structuredData'
import { InitTheme } from '@/providers/Theme/InitTheme'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'

import './globals.css'
import { getSiteURL, SITE } from '@/utilities/siteConfig'

const inter = Inter({
  display: 'swap',
  subsets: ['latin'],
  variable: '--font-inter',
})
const geistMono = localFont({
  adjustFontFallback: false,
  fallback: [
    'ui-monospace',
    'SFMono-Regular',
    'Roboto Mono',
    'Menlo',
    'Monaco',
    'Liberation Mono',
    'DejaVu Sans Mono',
    'Courier New',
    'monospace',
  ],
  preload: false,
  src: '../../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2',
  variable: '--font-geist-mono',
  weight: '100 900',
})
const googleAnalyticsID = process.env.NEXT_PUBLIC_GA_ID?.trim() || ''
const enableVercelAnalytics = process.env.NEXT_PUBLIC_ENABLE_VERCEL_ANALYTICS === 'true'
const enableVercelSpeedInsights = process.env.NEXT_PUBLIC_ENABLE_VERCEL_SPEED_INSIGHTS === 'true'

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={cn(inter.variable, geistMono.variable)} lang="en" suppressHydrationWarning>
      <head>
        <InitTheme />
        {googleAnalyticsID ? (
          <>
            <Script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${googleAnalyticsID}');`}
            </Script>
          </>
        ) : null}
        <link href="/favicon.ico" rel="shortcut icon" />
        <link href="/favicon.ico" rel="icon" sizes="32x32" />
        <link href="/favicon.svg" rel="icon" type="image/svg+xml" />
        <link href="/apple-touch-icon.png" rel="apple-touch-icon" />
        <link color="#F2873A" href="/favicon.svg" rel="mask-icon" />
      </head>
      <body>
        <Providers>
          {/* The group and its website, referenced by @id from every page's structured data. */}
          <JsonLd data={graph(organizationNode(), websiteNode())} />
          <Header />
          {children}
          <Footer />
          {enableVercelAnalytics ? <Analytics /> : null}
          {enableVercelSpeedInsights ? <SpeedInsights /> : null}
        </Providers>
      </body>
    </html>
  )
}

const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim()
const bingSiteVerification = process.env.BING_SITE_VERIFICATION?.trim()
const naverSiteVerification = process.env.NAVER_SITE_VERIFICATION?.trim()

export const metadata: Metadata = {
  metadataBase: new URL(getSiteURL()),
  applicationName: SITE.name,
  title: {
    default: `${SITE.shortName} | ${SITE.tagline}`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  keywords: [...SITE.topics, 'Seoul National University', 'SNU College of Medicine'],
  openGraph: mergeOpenGraph(),
  twitter: {
    card: 'summary_large_image',
  },
  // Search engine ownership checks (Google Search Console, Bing Webmaster Tools, Naver Search
  // Advisor). Set the token from each tool's "HTML tag" method as an environment variable.
  verification: {
    ...(googleSiteVerification ? { google: googleSiteVerification } : {}),
    ...(bingSiteVerification || naverSiteVerification
      ? {
          other: {
            ...(bingSiteVerification ? { 'msvalidate.01': bingSiteVerification } : {}),
            ...(naverSiteVerification ? { 'naver-site-verification': naverSiteVerification } : {}),
          },
        }
      : {}),
  },
}
