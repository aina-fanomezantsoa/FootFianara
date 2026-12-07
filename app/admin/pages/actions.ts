"use server";

import { revalidatePath } from "next/cache";
import {
  clePage,
  deplacer,
  estPage,
  estTexte,
  lireBlocs,
  PAGES,
  type Bloc,
} from "@/lib/blocs";
import { requireRole } from "@/lib/auth";
import { ecrire } from "@/lib/crud-admin";
import { db } from "@/lib/db";
import { parseTexte, type Valid } from "@/lib/referentiel";

// Lit la mise en page, la transforme, l'enregistre.
async function changer(
  f: FormData,
  transformer: (blocs: Bloc[]) => Bloc[],
  validation: Valid<unknown> = { data: null },
) {
  await requireRole("ADMIN");
  const page = String(f.get("page"));
  if (!estPage(page)) return;
  const key = clePage(page);
  await ecrire(`/admin/pages?page=${page}`, validation, async () => {
    const ligne = await db.setting.findUnique({ where: { key } });
    const value = JSON.stringify(transformer(lireBlocs(page, ligne?.value)));
    await db.setting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
  });
  revalidatePath(PAGES[page].path);
}

const id = (f: FormData) => String(f.get("id"));

export async function monter(f: FormData) {
  await changer(f, (blocs) => deplacer(blocs, id(f), -1));
}
export async function descendre(f: FormData) {
  await changer(f, (blocs) => deplacer(blocs, id(f), 1));
}
export async function basculer(f: FormData) {
  await changer(f, (blocs) =>
    blocs.map((b) => (b.id === id(f) ? { ...b, masque: !b.masque } : b)),
  );
}
export async function supprimerTexte(f: FormData) {
  await changer(f, (blocs) =>
    blocs.filter((b) => !(estTexte(b) && b.id === id(f))),
  );
}
export async function ajouterTexte(f: FormData) {
  const v = parseTexte(f);
  await changer(
    f,
    (blocs) =>
      "data" in v
        ? [...blocs, { id: `texte-${Date.now()}`, ...v.data }]
        : blocs,
    v,
  );
}
export async function modifierTexte(f: FormData) {
  const v = parseTexte(f);
  await changer(
    f,
    (blocs) =>
      blocs.map((b) =>
        "data" in v && estTexte(b) && b.id === id(f) ? { ...b, ...v.data } : b,
      ),
    v,
  );
}
