import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { Geist } from "next/font/google";
import { Suspense } from "react";
import { opsFlags } from "@cavepro/platform/flags";
import { SENTRY_TUNNEL_META } from "@cavepro/platform/sentry-transport";
import messages from "@cavepro/i18n/messages/fr.json";
import "./globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: messages.backoffice.home.title,
  robots: { index: false, follow: false },
};

/** Tells the browser Sentry transport whether to go through /sentry-tunnel (the `sentry-tunnel` flag). */
async function SentryTunnelMeta() {
  const enabled = await opsFlags.sentryTunnel();
  return <meta name={SENTRY_TUNNEL_META} content={enabled ? "on" : "off"} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Suspense>
          <NextIntlClientProvider>{children}</NextIntlClientProvider>
        </Suspense>
        <Suspense>
          <SentryTunnelMeta />
        </Suspense>
      </body>
    </html>
  );
}
