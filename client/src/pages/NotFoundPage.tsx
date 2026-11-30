import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Seo } from '../components/Seo';

export function NotFoundPage() {
  return (
    <>
      <Seo
        title="Page Not Found"
        description="The requested page could not be found."
        noIndex
      />
      <section className="relative overflow-hidden py-20 sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-12 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
        />
        <Container className="relative max-w-2xl">
          <Card className="space-y-6 bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-8 sm:p-10 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10">
            <SectionHeading
              as="h1"
              tabIndex={-1}
              eyebrow="404"
              title="Page Not Found"
              highlightWord="Found"
            />
            <p className="text-lg leading-relaxed text-text-muted">
              The page you are looking for does not exist or has been moved.
            </p>
            <div>
              <Button to="/">Back to Home</Button>
            </div>
          </Card>
        </Container>
      </section>
    </>
  );
}
