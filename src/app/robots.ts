import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://accounts.f0undrteam.site';
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/login',
          '/signup',
          '/oauth/demo',
          '/privacy',
          '/terms',
          '/cookie-policy',
        ],
        disallow: [
          '/admin',
          '/profile',
          '/reports',
          '/oauth/consent',
          '/reset-password',
          '/verify-email',
          '/api/',
          '/auth/',
        ],
      },
    ],
    sitemap: `${baseUrl.replace(/\/$/, '')}/sitemap.xml`,
  };
}
