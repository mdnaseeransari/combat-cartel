import { Check } from 'lucide-react';
import { formatInr } from '../lib/links';
import type { PublicPricingPlan } from '../lib/schemas';
import { Button } from './ui/Button';
import { Card } from './ui/Card';

interface PricingCardProps {
  plan: PublicPricingPlan;
  whatsappHref?: string | null;
}

export function PricingCard({ plan, whatsappHref = null }: PricingCardProps) {
  return (
    <Card
      className={`flex h-full flex-col justify-between gap-7 rounded-[28px] p-7 sm:p-8 ${
        plan.isHighlighted
          ? 'border-accent/65 bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--color-accent)_16%,transparent),transparent_65%),var(--color-surface)] shadow-[0_0_36px_-8px_color-mix(in_srgb,var(--color-accent)_32%,transparent)]'
          : 'bg-surface'
      }`}
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-3xl tracking-wide uppercase text-text">
            {plan.name}
          </h3>
          {plan.isHighlighted ? (
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-text-on-accent">
              Most Popular
            </span>
          ) : null}
        </div>

        <div className="flex items-baseline gap-2">
          <span className="font-display text-5xl sm:text-6xl leading-none tracking-wide text-text">
            {formatInr(plan.priceInr)}
          </span>
          <span className="text-sm text-text-muted">{plan.periodLabel}</span>
        </div>

        <p className="text-sm leading-relaxed text-text-muted">{plan.description}</p>

        <ul className="space-y-3 border-t border-border pt-5">
          {plan.features.map((feature, index) => (
            <li key={`${plan.id}-feat-${index}`} className="flex items-start gap-3 text-sm text-text">
              <span
                aria-hidden="true"
                className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                  plan.isHighlighted ? 'bg-accent/20 text-accent' : 'bg-primary/15 text-primary'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
              </span>
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2.5 pt-2">
        <Button to="/trial" variant={plan.isHighlighted ? 'primary' : 'secondary'} className="w-full">
          Book a free trial
        </Button>
        {whatsappHref ? (
          <Button href={whatsappHref} external variant="secondary" className="w-full">
            Enquire on WhatsApp
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
