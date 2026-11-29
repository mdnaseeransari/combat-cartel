import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { clientEnv } from '../../lib/env';

interface AdminComingSoonPageProps {
  adminEmail: string;
  sectionTitle: string;
}

export function AdminComingSoonPage({ adminEmail, sectionTitle }: AdminComingSoonPageProps) {
  const adminBase = `/${clientEnv.adminPath}`;

  return (
    <AdminLayout adminEmail={adminEmail} pageTitle={`${sectionTitle} — Admin`}>
      <div className="max-w-xl space-y-6">
        <h1 className="font-display text-4xl tracking-wide uppercase text-text">
          {sectionTitle}
        </h1>
        <Card className="space-y-4">
          <p className="text-base font-medium text-text">Coming in the next step.</p>
          <p className="text-sm text-text-muted">
            Content editing and image uploads for {sectionTitle} will be enabled in the next part of
            the admin setup.
          </p>
          <Button to={adminBase} variant="secondary" className="min-h-[44px]">
            Back to Dashboard
          </Button>
        </Card>
      </div>
    </AdminLayout>
  );
}
