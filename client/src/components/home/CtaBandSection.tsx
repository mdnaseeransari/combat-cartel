import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Container } from '../ui/Container';
import { Reveal } from '../ui/Reveal';

export function CtaBandSection() {
  return (
    <section className="bg-bg py-16 sm:py-24">
      <Container>
        <Reveal>
          <Card className="flex flex-col items-center gap-6 rounded-[32px] bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--color-primary)_14%,transparent),transparent_65%),var(--color-surface)] px-6 py-12 sm:px-12 sm:py-16 text-center">
            <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
              First Session
            </p>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[0.98] tracking-wide uppercase text-text">
              Ready To <span className="text-accent">Start?</span>
            </h2>
            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-text-muted">
              Step onto the mat and experience a coach-led session before you join.
            </p>
            <Button to="/trial">Book Free Trial</Button>
          </Card>
        </Reveal>
      </Container>
    </section>
  );
}
