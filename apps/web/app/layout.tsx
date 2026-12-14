import { Toaster } from "@cavepro/ui/components/sonner";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { opsFlags } from "@cavepro/platform/flags";
import { SENTRY_TUNNEL_META } from "@cavepro/platform/sentry-transport";
import messages from "@cavepro/i18n/messages/fr.json";
import "./globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: messages.common.appName,
  description: messages.common.tagline,
};

/** Tells the browser Sentry transport whether to go through /sentry-tunnel (the `sentry-tunnel` flag). */
async function SentryTunnelMeta() {
  const enabled = await opsFlags.sentryTunnel();
  return <meta name={SENTRY_TUNNEL_META} content={enabled ? "on" : "off"} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  // French is the only locale for now (ADR-015); `lang` follows the session once others exist.
  return (
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* The locale comes from the session (request headers), so it resolves inside Suspense. */}
        <Suspense>
          <NextIntlClientProvider>{children}</NextIntlClientProvider>
        </Suspense>
        <Suspense>
          <SentryTunnelMeta />
        </Suspense>
        <Toaster />
      </body>
    </html>
  );
}
