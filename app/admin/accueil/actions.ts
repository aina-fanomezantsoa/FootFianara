"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { ecrire } from "@/lib/crud-admin";
import { db } from "@/lib/db";
import { imagesDuFormulaire } from "@/lib/images";
import { parseHero, type Valid } from "@/lib/referentiel";

async function valider(f: FormData): Promise<Valid<Record<string, string>>> {
  await requireRole("ADMIN");
  const v = parseHero(f);
  if ("erreur" in v) return v;
  const img = await imagesDuFormulaire(f, "heroImage");
  return "erreur" in img ? img : { data: { ...v.data, ...img.data } };
}

export async function modifierHero(f: FormData) {
  const v = await valider(f);
  await ecrire("/admin/accueil", v, () =>
    db.$transaction(
      Object.entries((v as { data: Record<string, string> }).data).map(
        ([key, value]) =>
          db.setting.upsert({
            where: { key },
            create: { key, value },
            update: { value },
          }),
      ),
    ),
  );
  revalidatePath("/");
}
