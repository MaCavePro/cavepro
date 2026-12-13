"use client";

import messages from "@cavepro/i18n/messages/fr.json";
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

// Renders outside the root layout, so it reads the French messages directly instead of next-intl.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="fr">
      <body>
        <main>
          <h1>{messages.common.error.title}</h1>
          <p>{messages.common.error.body}</p>
        </main>
      </body>
    </html>
  );
}
