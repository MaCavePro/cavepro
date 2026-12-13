"use client";

import { authClient } from "@cavepro/auth/client";
import { Button } from "@cavepro/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@cavepro/ui/components/card";
import { Field, FieldGroup, FieldLabel } from "@cavepro/ui/components/field";
import { Input } from "@cavepro/ui/components/input";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Password, then the TOTP code when two-factor is enabled. */
export default function SignInPage() {
  const t = useTranslations("backoffice.signIn");
  const router = useRouter();
  const [step, setStep] = useState<"password" | "totp">("password");
  const [error, setError] = useState<string | null>(null);

  async function onPassword(formData: FormData) {
    setError(null);
    const { data, error } = await authClient.signIn.email({
      email: String(formData.get("email")),
      password: String(formData.get("password")),
    });
    if (error) return setError(error.message ?? t("failed"));
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return setStep("totp");
    router.push("/setup-2fa");
  }

  async function onTotp(formData: FormData) {
    setError(null);
    const { error } = await authClient.twoFactor.verifyTotp({ code: String(formData.get("code")) });
    if (error) return setError(error.message ?? t("failed"));
    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
        </CardHeader>
        <CardContent>
          {step === "password" ? (
            <form action={onPassword}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
                  <Input id="email" name="email" type="email" autoComplete="email" required />
                </Field>
                <Field>
                  <FieldLabel htmlFor="password">{t("password")}</FieldLabel>
                  <Input id="password" name="password" type="password" autoComplete="current-password" required />
                </Field>
                {error ? <p className="text-destructive text-sm">{error}</p> : null}
                <Button type="submit">{t("submit")}</Button>
              </FieldGroup>
            </form>
          ) : (
            <form action={onTotp}>
              <FieldGroup>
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
