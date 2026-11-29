import { useEffect, useRef, useState } from 'react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { clientEnv } from '../../lib/env';

interface TurnstileWidgetProps {
  resetKey: number;
  onTokenChange: (token: string) => void;
  errorMessage?: string;
}

export function TurnstileWidget({
  resetKey,
  onTokenChange,
  errorMessage,
}: TurnstileWidgetProps) {
  const turnstileRef = useRef<TurnstileInstance | null>(null);
  const [widgetNotice, setWidgetNotice] = useState<{ resetKey: number; text: string } | null>(null);
  const siteKey = clientEnv.turnstileSiteKey;

  useEffect(() => {
    if (resetKey === 0) {
      return;
    }
    onTokenChange('');
    turnstileRef.current?.reset();
  }, [resetKey, onTokenChange]);

  if (!siteKey) {
    return (
      <div
        role="status"
        className="rounded-md border border-accent/50 bg-surface-elevated px-4 py-3 text-xs text-text-muted"
      >
        Human verification is not configured right now. You can still reach us directly by phone or
        WhatsApp.
      </div>
    );
  }

  const activeNotice = widgetNotice?.resetKey === resetKey ? widgetNotice.text : null;
  const displayError = errorMessage ?? activeNotice;

  return (
    <div className="space-y-2">
      <div className="min-h-[65px] overflow-x-auto">
        <Turnstile
          ref={turnstileRef}
          siteKey={siteKey}
          options={{
            theme: 'dark',
            appearance: 'interaction-only',
          }}
          onSuccess={(token) => {
            setWidgetNotice(null);
            onTokenChange(token);
          }}
          onExpire={() => {
            onTokenChange('');
            setWidgetNotice({
              resetKey,
              text: 'Verification expired. Please complete the check again.',
            });
          }}
          onError={() => {
            onTokenChange('');
            setWidgetNotice({
              resetKey,
              text: 'Verification could not load. Please retry.',
            });
          }}
        />
      </div>
      {displayError ? (
        <p role="alert" className="text-xs font-medium text-accent">
          {displayError}
        </p>
      ) : null}
    </div>
  );
}
