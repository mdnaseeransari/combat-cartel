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
      <Container className="py-20 sm:py-28 space-y-6 text-center">
        <SectionHeading
          as="h1"
          tabIndex={-1}
          align="center"
          eyebrow="404"
          title="Page Not Found"
          highlightWord="Found"
          highlightTone="accent"
        />
        <p className="mx-auto max-w-md text-sm sm:text-base text-text-muted">
          The page you are looking for does not exist or has been moved.
        </p>
        <Button to="/">Back to Home</Button>
      </Container>
    </>
  );
}
