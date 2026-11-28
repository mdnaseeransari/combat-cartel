import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';

export function CtaBandSection() {
  return (
    <section className="bg-bg py-14">
      <Container>
        <Card className="flex flex-col items-start justify-between gap-6 border-primary/40 bg-surface-elevated sm:flex-row sm:items-center">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
              First Session
            </p>
            <h2 className="font-display text-4xl tracking-wide uppercase text-text">
              Ready to start?
            </h2>
            <p className="text-sm text-text-muted">
              Step onto the mat and experience a coach-led session before you join.
            </p>
          </div>
          <Button to="/trial" className="shrink-0">
            Book Free Trial
          </Button>
        </Card>
      </Container>
    </section>
  );
}
