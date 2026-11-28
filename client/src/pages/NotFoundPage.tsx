import { Button } from '../components/ui/Button';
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
      <Container className="py-16 space-y-6">
        <SectionHeading
          as="h1"
          tabIndex={-1}
          eyebrow="404"
          title="Page Not Found"
          highlightWord="Found"
        />
        <p className="text-sm text-text-muted">
          The page you are looking for does not exist or has been moved.
        </p>
        <Button to="/">Back to Home</Button>
      </Container>
    </>
  );
}
