"use server";

import { requireSession } from "@cavepro/auth";
import { createWine, CreateWineInput } from "@cavepro/domain-cellar";
import { ForbiddenError } from "@cavepro/platform";
import { moduleEnabled } from "@cavepro/platform/flags";
import { tagContext } from "@cavepro/platform/observability";
import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";

export type CreateWineState = { ok: boolean; error?: string; fieldErrors?: Record<string, string[] | undefined> };

/**
 * ADR-001 action shape: session → module entitlement → domain command. No logic here.
 */
export async function createWineAction(_prev: CreateWineState, formData: FormData): Promise<CreateWineState> {
  const ctx = await requireSession();
  tagContext(ctx);
  const t = await getTranslations("common");
  if (!(await moduleEnabled(ctx, "cellar"))) return { ok: false, error: t("forbidden") };

  const parsed = CreateWineInput.safeParse({
    producer: formData.get("producer"),
    cuvee: formData.get("cuvee") || undefined,
    appellation: formData.get("appellation") || undefined,
    colour: formData.get("colour"),
  });
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };

  try {
    await createWine(ctx, parsed.data);
  } catch (error) {
    if (error instanceof ForbiddenError) return { ok: false, error: t("forbidden") };
    throw error;
  }
  revalidatePath("/");
  return { ok: true };
}
