import { requireCaveProAdmin } from "@cavepro/auth";
import { Card, CardDescription, CardHeader, CardTitle } from "@cavepro/ui/components/card";
import { getTranslations } from "next-intl/server";

export default async function BackofficeHome() {
  await requireCaveProAdmin();
  const t = await getTranslations("backoffice.home");
  return (
    <main className="mx-auto w-full max-w-5xl p-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{t("body")}</CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}
