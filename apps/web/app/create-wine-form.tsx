"use client";

import { Colour } from "@cavepro/domain-cellar/types";
import { Button } from "@cavepro/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@cavepro/ui/components/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@cavepro/ui/components/field";
import { Input } from "@cavepro/ui/components/input";
import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { createWineAction, type CreateWineState } from "./actions/wines";

const initial: CreateWineState = { ok: false };

export function CreateWineForm() {
  const t = useTranslations("cellar.wine.create");
  const tColour = useTranslations("common.colour");
  const [state, action, pending] = useActionState(createWineAction, initial);
  const errors = state.fieldErrors ?? {};

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action}>
          <FieldGroup>
            <Field data-invalid={Boolean(errors.producer)}>
              <FieldLabel htmlFor="producer">{t("producer")}</FieldLabel>
              <Input id="producer" name="producer" required />
              <FieldError errors={errors.producer?.map((message) => ({ message }))} />
            </Field>
            <Field>
              <FieldLabel htmlFor="cuvee">{t("cuvee")}</FieldLabel>
              <Input id="cuvee" name="cuvee" />
            </Field>
            <Field>
              <FieldLabel htmlFor="appellation">{t("appellation")}</FieldLabel>
              <Input id="appellation" name="appellation" />
            </Field>
            <Field>
              <FieldLabel htmlFor="colour">{t("colour")}</FieldLabel>
              <select
                id="colour"
                name="colour"
                className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                defaultValue="red"
              >
                {Colour.options.map((colour) => (
                  <option key={colour} value={colour}>
                    {tColour(colour)}
                  </option>
                ))}
              </select>
            </Field>
            {state.error ? <p className="text-destructive text-sm">{state.error}</p> : null}
            <Button type="submit" disabled={pending}>
              {t("submit")}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
