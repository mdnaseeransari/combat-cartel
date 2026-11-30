import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { Reveal } from '../ui/Reveal';

export function CtaBandSection() {
  return (
    <section className="bg-bg py-12 sm:py-16">
      <Container>
        <Reveal>
          <Card className="flex flex-col items-start justify-between gap-5 rounded-lg bg-surface-elevated border-l-4 border-l-accent p-5 sm:p-6 shadow-lg shadow-bg/50 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                <span aria-hidden="true" className="h-0.5 w-5 bg-accent" />
                <span>First Session</span>
              </p>
              <h2 className="font-display text-3xl sm:text-4xl leading-[1.05] tracking-wide uppercase text-text">
                Ready to start?
              </h2>
              <p className="max-w-2xl text-base font-normal leading-relaxed text-text-muted">
                Step onto the mat and experience a coach-led session before you join.
              </p>
            </div>
            <Button to="/trial" className="shrink-0">
              Book Free Trial
            </Button>
          </Card>
        </Reveal>
      </Container>
    </section>
  );
}
