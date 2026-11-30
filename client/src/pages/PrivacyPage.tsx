import { Seo } from '../components/Seo';
import { Card } from '../components/ui/Card';
import { Container } from '../components/ui/Container';
import { SectionHeading } from '../components/ui/SectionHeading';

export function PrivacyPage() {
  return (
    <>
      <Seo
        title="Privacy Notice"
        description="Draft privacy notice describing how Combat Cartel handles trial bookings and enquiries."
        canonicalPath="/privacy"
      />
      <Container className="py-16 sm:py-20 space-y-10">
        <div className="space-y-4">
          <SectionHeading
            as="h1"
            tabIndex={-1}
            eyebrow="Draft Policy"
            title="Privacy Notice"
            highlightWord="Privacy"
            highlightTone="accent"
          />
          <div
            role="note"
            className="rounded-[24px] border border-accent/60 bg-surface-elevated p-5 text-sm text-text"
          >
            <p className="font-semibold text-accent uppercase tracking-wide">
              Draft for Owner Review
            </p>
            <p className="mt-1 text-text-muted">
              This Privacy Notice is a draft template. Replace every{' '}
              <code className="text-text">[PLACEHOLDER]</code> section with your confirmed business
              and retention details and have it reviewed before publishing.
            </p>
          </div>
        </div>

        <Card className="space-y-6 text-sm leading-relaxed text-text-muted">
          <section className="space-y-2">
            <h2 className="font-display text-2xl tracking-wide uppercase text-text">
              1. Who We Are
            </h2>
            <p>
              This website is operated by <strong className="text-text">[PLACEHOLDER: Legal Business Name]</strong>{' '}
              (&ldquo;Combat Cartel&rdquo;), located at <strong className="text-text">[PLACEHOLDER: Academy Address]</strong>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl tracking-wide uppercase text-text">
              2. What We Collect
            </h2>
            <p>When you submit the Trial Booking or Contact Enquiry form, we collect:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Your name and Indian mobile phone number (required).</li>
              <li>Your email address, if you choose to provide it.</li>
              <li>Your preferred class, preferred trial date, and any message or goals you share.</li>
              <li>Your consent confirmation and basic anti-spam verification tokens.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl tracking-wide uppercase text-text">
              3. Why We Collect It
            </h2>
            <p>
              We use the information you submit solely to follow up on your trial booking or
              enquiry, schedule classes, and protect our public forms against automated spam or
              abuse.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl tracking-wide uppercase text-text">
              4. How Long We Keep It
            </h2>
            <p>
              <strong className="text-text">[PLACEHOLDER: Retention period]</strong> — Specify here
              how long trial booking and enquiry records are retained before deletion or anonymization.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl tracking-wide uppercase text-text">
              5. Who Processes Your Information
            </h2>
            <p>
              Form submissions are stored in our academy database infrastructure and protected by{' '}
              <strong className="text-text">Cloudflare Turnstile</strong> for bot and spam
              verification. <strong className="text-text">[PLACEHOLDER: List any additional service providers]</strong>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl tracking-wide uppercase text-text">
              6. Your Choices
            </h2>
            <p>
              Optional fields such as email, preferred date, and extra notes can be left blank. You
              may ask us to update or delete your contact submission using the contact details below.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl tracking-wide uppercase text-text">
              7. Cookies &amp; Browser Storage
            </h2>
            <p>
              We do not use advertising cookies, analytics trackers, or browser{' '}
              <code className="text-text">localStorage</code>/<code className="text-text">sessionStorage</code>{' '}
              to store your form entries. Cloudflare Turnstile may set strictly necessary security
              data when checking automated traffic on form pages.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-2xl tracking-wide uppercase text-text">
              8. Contact
            </h2>
            <p>
              For questions or requests about your submission details, contact:{' '}
              <strong className="text-text">[PLACEHOLDER: Owner Name / Privacy Email / Phone]</strong>.
            </p>
          </section>
        </Card>
      </Container>
    </>
  );
}
