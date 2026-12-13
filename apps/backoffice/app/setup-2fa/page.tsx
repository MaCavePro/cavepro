"use client";

import { authClient } from "@cavepro/auth/client";
import { Button } from "@cavepro/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@cavepro/ui/components/card";
import { Field, FieldGroup, FieldLabel } from "@cavepro/ui/components/field";
import { Input } from "@cavepro/ui/components/input";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** The backoffice refuses any session without two-factor (ADR-001). Enrol an authenticator app here. */
export default function SetupTwoFactorPage() {
  const t = useTranslations("backoffice.setup2fa");
  const router = useRouter();
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onEnable(formData: FormData) {
    setError(null);
    const { data, error } = await authClient.twoFactor.enable({
      password: String(formData.get("password")),
      method: "totp",
      issuer: "CavePro",
    });
    if (error || !data || data.method !== "totp") return setError(error?.message ?? t("failed"));
    setTotpUri(data.totpURI);
  }

  async function onVerify(formData: FormData) {
    setError(null);
    const { error } = await authClient.twoFactor.verifyTotp({ code: String(formData.get("code")) });
    if (error) return setError(error.message ?? t("failed"));
    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{t("body")}</CardDescription>
        </CardHeader>
        <CardContent>
          {totpUri === null ? (
            <form action={onEnable}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
                  <Input id="password" name="password" type="password" autoComplete="current-password" required />
                </Field>
                {error ? <p className="text-destructive text-sm">{error}</p> : null}
                <Button type="submit">{t("enable")}</Button>
              </FieldGroup>
            </form>
          ) : (
            <form action={onVerify}>
              <FieldGroup>
                <p className="break-all font-mono text-xs">{totpUri}</p>
                <Field>
                  <FieldLabel htmlFor="code">{t("code")}</FieldLabel>
                  <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" required />
                </Field>
                {error ? <p className="text-destructive text-sm">{error}</p> : null}
                <Button type="submit">{t("verify")}</Button>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
