import { resolveSiteOrigin } from '../lib/seo';

interface SeoProps {
  title: string;
  description: string;
  canonicalPath?: string;
  noIndex?: boolean;
}

export function Seo({ title, description, canonicalPath, noIndex = false }: SeoProps) {
  const fullTitle = title.includes('Combat Cartel') ? title : `${title} | Combat Cartel`;
  const siteOrigin = resolveSiteOrigin();
  const canonicalUrl =
    canonicalPath && siteOrigin ? `${siteOrigin}${canonicalPath}` : undefined;

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:locale" content="en_IN" />
      {canonicalUrl ? <meta property="og:url" content={canonicalUrl} /> : null}
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {canonicalUrl ? <link rel="canonical" href={canonicalUrl} /> : null}
      {noIndex ? <meta name="robots" content="noindex,nofollow" /> : null}
    </>
  );
}
