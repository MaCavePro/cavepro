import { Toaster } from "@cavepro/ui/components/sonner";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import messages from "@cavepro/i18n/messages/fr.json";
import "./globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: messages.common.appName,
  description: messages.common.tagline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // French is the only locale for now (ADR-015); `lang` follows the session once others exist.
  return (
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* The locale comes from the session (request headers), so it resolves inside Suspense. */}
        <Suspense>
          <NextIntlClientProvider>{children}</NextIntlClientProvider>
        </Suspense>
        <Toaster />
      </body>
    </html>
  );
}
