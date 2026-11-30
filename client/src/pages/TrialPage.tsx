import { CalendarCheck, CheckCircle2, PhoneCall } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { TrialBookingForm } from '../components/forms/TrialBookingForm';
import { Seo } from '../components/Seo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { SectionHeading } from '../components/ui/SectionHeading';
import { useSiteSettings } from '../hooks/usePublicApi';
import { telLink, whatsappLink } from '../lib/links';

const TRIAL_PERKS = [
  'Beginner-friendly coaching — no prior combat sports experience required.',
  'Guided warm-up, fundamentals, and pad or mat work with an academy coach.',
  'Meet the team, see the mats, and choose a plan only if it feels right.',
] as const;

export default function TrialPage() {
  const [searchParams] = useSearchParams();
  const classSlugParam = searchParams.get('class');
  const settingsQuery = useSiteSettings();
  const settings = settingsQuery.data ?? null;

  const phoneHref = settings ? telLink(settings.phone) : null;
  const waHref = settings
    ? whatsappLink(settings.whatsappNumber, 'Hi Combat Cartel, I want to book a free trial class.')
    : null;

  return (
    <>
      <Seo
        title="Book a Free Trial"
        description="Book a free MMA, Boxing, Muay Thai, or Grappling trial session at Combat Cartel."
        canonicalPath="/trial"
      />
      <Container className="py-16 sm:py-20 space-y-12">
        <SectionHeading
          as="h1"
          tabIndex={-1}
          eyebrow="Free Trial"
          title="Book Your Trial Session"
          highlightWord="Trial"
          highlightTone="accent"
        />

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <TrialBookingForm initialClassSlug={classSlugParam} />
          </div>

          <aside className="space-y-6 lg:col-span-5">
            <Card className="space-y-4">
              <div className="flex items-center gap-2 text-accent">
                <CalendarCheck className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-display text-2xl tracking-wide uppercase text-text">
                  What To Expect
                </h2>
              </div>
              <ul className="space-y-3">
                {TRIAL_PERKS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-text-muted">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button to="/classes" variant="secondary">
                  View Schedule
                </Button>
                <Button to="/pricing" variant="secondary">
                  Membership Plans
                </Button>
              </div>
            </Card>

            {phoneHref || waHref ? (
              <Card className="space-y-3">
                <h2 className="font-display text-2xl tracking-wide uppercase text-text">
                  Prefer Direct Contact?
                </h2>
                <p className="text-sm text-text-muted">
                  Call the front desk or message us directly on WhatsApp to pick your slot.
                </p>
                <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
                  {phoneHref && settings ? (
                    <Button href={phoneHref} variant="secondary" className="w-full justify-start">
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                      {settings.phone}
                    </Button>
                  ) : null}
                  {waHref ? (
                    <Button href={waHref} external className="w-full">
                      Chat on WhatsApp
                    </Button>
                  ) : null}
                </div>
              </Card>
            ) : null}
          </aside>
        </div>
      </Container>
    </>
  );
}
