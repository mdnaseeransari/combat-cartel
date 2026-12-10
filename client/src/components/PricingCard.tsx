import { Check } from 'lucide-react';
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
      className={`flex h-full flex-col justify-between gap-6 ${
        plan.isHighlighted
          ? 'border-accent/80 shadow-[0_0_28px_color-mix(in_srgb,var(--color-accent)_24%,transparent)]'
          : ''
      }`}
    >
      <div className="space-y-4">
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

        <p className="inline-flex rounded-full border border-border bg-bg px-3 py-1 text-xs font-semibold tracking-wider uppercase text-primary">
          {plan.periodLabel}
        </p>

        <p className="text-sm text-text-muted">{plan.description}</p>

        <ul className="space-y-2.5 pt-2">
          {plan.features.map((feature, index) => (
            <li key={`${plan.id}-feat-${index}`} className="flex items-start gap-2.5 text-sm text-text">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2.5">
        <Button to="/trial" variant={plan.isHighlighted ? 'primary' : 'secondary'} className="w-full">
          Book a free trial
        </Button>
        {whatsappHref ? (
          <Button href={whatsappHref} external variant="secondary" className="w-full">
            Enquire here
          </Button>
        ) : (
          <Button to="/contact" variant="secondary" className="w-full">
            Enquire here
          </Button>
        )}
      </div>
    </Card>
  );
}
