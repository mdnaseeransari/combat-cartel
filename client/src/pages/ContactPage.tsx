import { Clock, Mail, MapPin, MessageCircle, PhoneCall } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ContactEnquiryForm } from '../components/forms/ContactEnquiryForm';
import { JsonLd } from '../components/JsonLd';
import { Seo } from '../components/Seo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { SectionHeading } from '../components/ui/SectionHeading';
import { DelayedLoadingBanner, Skeleton } from '../components/ui/Skeleton';
import { useDelayedLoading, useSiteSettings } from '../hooks/usePublicApi';
import { isValidMapEmbedUrl, mailtoLink, telLink, whatsappLink } from '../lib/links';
import { buildStructuredDataJsonLd, resolveSiteOrigin } from '../lib/seo';

export function ContactPage() {
  const settingsQuery = useSiteSettings();
  const isSlowLoading = useDelayedLoading(settingsQuery.isLoading);
  const settings = settingsQuery.data ?? null;
  const structuredData = buildStructuredDataJsonLd(settings, resolveSiteOrigin());

  const phoneHref = settings ? telLink(settings.phone) : null;
  const waHref = settings
    ? whatsappLink(settings.whatsappNumber, 'Hi Combat Cartel, I have a question.')
    : null;
  const emailHref = settings ? mailtoLink(settings.email) : null;
  const safeMapUrl =
    settings?.mapEmbedUrl && isValidMapEmbedUrl(settings.mapEmbedUrl)
      ? settings.mapEmbedUrl.trim()
      : null;

  return (
    <>
      <Seo
        title="Contact"
        description="Get in touch with Combat Cartel for memberships, schedules, gear, and general questions."
        canonicalPath="/contact"
      />
      <JsonLd data={structuredData} />
      <Container className="py-16 sm:py-20 space-y-14">
        <div className="space-y-4">
          <SectionHeading
            as="h1"
            tabIndex={-1}
            eyebrow="Get in Touch"
            title="Contact Combat Cartel"
            highlightWord="Contact"
            highlightTone="accent"
          />
          <p className="max-w-2xl text-sm sm:text-base text-text-muted">
            Looking to join, pick the right class, or visit the academy? Send an enquiry below or
            reach us directly. Ready to step onto the mat?{' '}
            <Link to="/trial" className="text-primary underline hover:text-text">
              Book a free trial instead
            </Link>
            .
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <section aria-labelledby="enquiry-form-heading" className="space-y-4 lg:col-span-7">
            <h2
              id="enquiry-form-heading"
              className="font-display text-3xl tracking-wide uppercase text-text"
            >
              Send an Enquiry
            </h2>
            <ContactEnquiryForm />
          </section>

          <aside aria-labelledby="contact-details-heading" className="space-y-6 lg:col-span-5">
            <h2
              id="contact-details-heading"
              className="font-display text-3xl tracking-wide uppercase text-text"
            >
              Academy Details
            </h2>

            {settingsQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-44 w-full" label="Loading contact details" />
                <DelayedLoadingBanner visible={isSlowLoading} />
              </div>
            ) : settings ? (
              <>
                <Card className="space-y-4">
                  <div className="space-y-3 text-sm">
                    {phoneHref ? (
                      <a
                        href={phoneHref}
                        className="flex items-center gap-3 text-text hover:text-primary"
                      >
                        <PhoneCall className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                        <span>{settings.phone}</span>
                      </a>
                    ) : (
                      <div className="flex items-center gap-3 text-text">
                        <PhoneCall className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                        <span>{settings.phone}</span>
                      </div>
                    )}

                    {emailHref && settings.email ? (
                      <a
                        href={emailHref}
                        className="flex items-center gap-3 text-text hover:text-primary"
                      >
                        <Mail className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                        <span>{settings.email.trim()}</span>
                      </a>
                    ) : null}

                    <div className="flex items-start gap-3 text-text-muted">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      <span>{settings.address}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    {waHref ? (
                      <Button href={waHref} external>
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        WhatsApp Us
                      </Button>
                    ) : null}
                    <Button to="/trial" variant="secondary">
                      Book Free Trial
                    </Button>
                  </div>
                </Card>

                {settings.openingHours.length > 0 ? (
                  <Card className="space-y-3">
                    <div className="flex items-center gap-2 text-accent">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      <h3 className="font-display text-2xl tracking-wide uppercase text-text">
                        Opening Hours
                      </h3>
                    </div>
                    <ul className="divide-y divide-border text-sm">
                      {settings.openingHours.map((entry) => (
                        <li
                          key={entry.day}
                          className="flex items-center justify-between gap-4 py-2"
                        >
                          <span className="font-medium text-text">{entry.day}</span>
                          <span className="text-text-muted">
                            {entry.isClosed ? 'Closed' : `${entry.open} – ${entry.close}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                ) : null}
              </>
            ) : (
              <Card>
                <p className="text-sm text-text-muted">
                  Academy details are unavailable right now. Please use the enquiry form or check
                  back shortly.
                </p>
              </Card>
            )}
          </aside>
        </div>

        <section aria-labelledby="location-map-heading" className="space-y-4">
          <h2
            id="location-map-heading"
            className="font-display text-3xl tracking-wide uppercase text-text"
          >
            Find the Gym
          </h2>
          {safeMapUrl ? (
            <div className="overflow-hidden rounded-[28px] border border-border bg-surface shadow-xl">
              <iframe
                src={safeMapUrl}
                title="Combat Cartel Location Map"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="h-80 w-full border-0"
              />
            </div>
          ) : (
            <Card>
              <p className="text-sm text-text-muted">
                {settings?.address
                  ? `Visit us at: ${settings.address}`
                  : 'Map location will be updated soon.'}
              </p>
            </Card>
          )}
        </section>
      </Container>
    </>
  );
}
