import { Seo } from '../components/Seo';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { SectionHeading } from '../components/ui/SectionHeading';

export interface PlaceholderPageProps {
  eyebrow: string;
  title: string;
  highlightWord?: string;
  seoTitle: string;
  seoDescription: string;
  canonicalPath?: string;
  noIndex?: boolean;
  summary: string;
}

export function PlaceholderPage({
  eyebrow,
  title,
  highlightWord,
  seoTitle,
  seoDescription,
  canonicalPath,
  noIndex = false,
  summary,
}: PlaceholderPageProps) {
  return (
    <>
      <Seo
        title={seoTitle}
        description={seoDescription}
        canonicalPath={canonicalPath}
        noIndex={noIndex}
      />
      <Container className="py-14 space-y-6">
        <SectionHeading
          as="h1"
          tabIndex={-1}
          eyebrow={eyebrow}
          title={title}
          highlightWord={highlightWord}
        />
        <Card>
          <p className="text-sm text-text-muted">{summary}</p>
        </Card>
      </Container>
    </>
  );
}
