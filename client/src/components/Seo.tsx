interface SeoProps {
  title: string;
  description: string;
  canonicalPath?: string;
  noIndex?: boolean;
}

export function Seo({ title, description, canonicalPath, noIndex = false }: SeoProps) {
  const fullTitle = title.includes('Combat Cartel') ? title : `${title} | Combat Cartel`;
  const canonicalUrl =
    canonicalPath && typeof window !== 'undefined'
      ? `${window.location.origin}${canonicalPath}`
      : undefined;

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      {canonicalUrl ? <link rel="canonical" href={canonicalUrl} /> : null}
      {noIndex ? <meta name="robots" content="noindex,nofollow" /> : null}
    </>
  );
}
