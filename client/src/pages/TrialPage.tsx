import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { SectionHeading } from '../components/ui/SectionHeading';
import { Seo } from '../components/Seo';

export default function TrialPage() {
  return (
    <>
      <Seo
        title="Book a Free Trial"
        description="[PLACEHOLDER] Book a free MMA, Boxing, Muay Thai, or Grappling trial session at Combat Cartel."
        canonicalPath="/trial"
      />
      <Container className="py-14 space-y-6">
        <SectionHeading
          as="h1"
          tabIndex={-1}
          eyebrow="Free Trial"
          title="Book Your Trial Session"
          highlightWord="Trial"
        />
        <Card className="space-y-4">
          <p className="text-sm text-text-muted">
            [PLACEHOLDER] Trial booking form coming in Task 8.
          </p>
          <Button to="/classes" variant="secondary">
            View Classes &amp; Schedule
          </Button>
        </Card>
      </Container>
    </>
  );
}
