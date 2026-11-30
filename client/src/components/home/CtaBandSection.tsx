import { Reveal } from '../Reveal';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';

export function CtaBandSection() {
  return (
    <section className="relative overflow-hidden bg-bg py-20 sm:py-28">
      <Container>
        <Reveal>
          <Card className="relative overflow-hidden bg-surface/65 backdrop-blur-xl border border-text/5 border-t-text/15 p-8 sm:p-12 shadow-2xl shadow-bg/95 ring-1 ring-inset ring-text/10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -left-20 h-60 w-60 rounded-full bg-primary/25 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -bottom-20 h-60 w-60 rounded-full bg-accent/15 blur-3xl"
            />
            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div className="space-y-3">
                <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] text-accent uppercase">
                  <span aria-hidden="true" className="h-px w-5 bg-accent" />
                  <span>First Session</span>
                </p>
                <h2 className="font-display text-4xl sm:text-5xl leading-[1.02] tracking-wide uppercase text-text">
                  Ready to start?
                </h2>
                <p className="max-w-2xl text-lg leading-relaxed text-text-muted">
                  Step onto the mat and experience a coach-led session before you join.
                </p>
              </div>
              <Button to="/trial" className="shrink-0">
                Book Free Trial
              </Button>
            </div>
          </Card>
        </Reveal>
      </Container>
    </section>
  );
}
