import { requireSession } from "@cavepro/auth";
import { moduleEnabled } from "@cavepro/platform/flags";
import { Card, CardHeader, CardTitle } from "@cavepro/ui/components/card";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

/** The bar module exists only for restaurants whose subscription includes it (ADR-001). */
export default async function BarPage() {
  const ctx = await requireSession();
  if (!(await moduleEnabled(ctx, "bar"))) notFound();
  const t = await getTranslations("bar.home");
  return (
    <main className="mx-auto w-full max-w-5xl p-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
        </CardHeader>
      </Card>
    </main>
  );
}
