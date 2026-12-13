# ADR-015 — French-first internationalisation with next-intl
Decision. Every string shown to a user goes through next-intl from the first commit. French is the only locale at launch and messages/fr.json is the source of truth; English is added when a customer needs it. Retrofitting later means touching every string and every formatted number.
Routing. No locale prefix in URLs. The app sits behind a login, needs no SEO, and stable URLs keep the offline cache simple. next-intl's setup without i18n routing reads the locale from the user's profile, then the tenant default, then fr.
Formats. One shared formats config: euros, French dates, and the site's time zone, never the browser's, so a phone set to another zone cannot shift a business day. Volumes are always shown in cellar units (bottles, glasses, cl) through one formatVolume helper; raw millilitres never reach the screen. Formatting is display only: parsing typed or extracted amounts stays with num() and decimal.js (ADR-007).
Keys and code. Code identifiers stay English (Glossary). Message keys are English and namespaced by bounded context (cellar.count.title). Emails, PDFs and CSV exports use the same messages on the server through getTranslations({ locale }). The backoffice uses the same library, French only.
CI gates. Message keys are typed through next-intl's TypeScript augmentation, so a missing or misspelt key fails tsc. react/jsx-no-literals flags hard-coded text in apps/*. Once a second locale exists, a script checks that every locale has the same keys.
Implementation.

```
// packages/i18n/src/request.ts
import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async () => {
  const { locale, timeZone } = await currentLocale(); // profile → tenant → 'fr'; tz from active site
  return {
    locale,
    timeZone,
    messages: (await import(`../messages/${locale}.json`)).default,
    formats: {
      number: { eur: { style: 'currency', currency: 'EUR' } },
      dateTime: { short: { day: '2-digit', month: '2-digit', year: 'numeric' } },
    },
  };
});

// usage in a component
const t = useTranslations('cellar.stock');
const format = useFormatter();
t('value', { amount: format.number(price.toNumber(), 'eur') }); // Decimal → number for display only
```
