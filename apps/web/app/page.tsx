import { requireSession } from "@cavepro/auth";
import { listSkus } from "@cavepro/domain-cellar";
import { centsToDecimal, type Cents } from "@cavepro/platform";
import { Card, CardContent, CardHeader, CardTitle } from "@cavepro/ui/components/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@cavepro/ui/components/table";
import { getFormatter, getTranslations } from "next-intl/server";
import { CreateWineForm } from "./create-wine-form";

export default async function CellarPage() {
  const ctx = await requireSession();
  const [t, tCommon, format, skus] = await Promise.all([
    getTranslations("cellar.list"),
    getTranslations("common"),
    getFormatter(),
    listSkus(ctx),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
        </CardHeader>
        <CardContent>
          {skus.length === 0 ? (
            <p className="text-muted-foreground">{t("empty")}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("columns.wine")}</TableHead>
                  <TableHead>{t("columns.vintage")}</TableHead>
                  <TableHead>{t("columns.format")}</TableHead>
                  <TableHead className="text-right">{t("columns.price")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {skus.map((sku) => (
                  <TableRow key={sku.skuId}>
                    <TableCell>
                      {[sku.producer, sku.cuvee].filter(Boolean).join(" · ")}
                    </TableCell>
                    <TableCell>{sku.year ?? tCommon("nonVintage")}</TableCell>
                    <TableCell>{tCommon("volume.centilitres", { count: sku.formatMl / 10 })}</TableCell>
                    <TableCell className="text-right">
                      {sku.priceCents === null
                        ? null
                        : format.number(centsToDecimal(sku.priceCents as Cents).toNumber(), "eur")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <CreateWineForm />
    </main>
  );
}
