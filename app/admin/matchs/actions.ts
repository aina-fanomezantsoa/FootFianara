"use server";

import { requireRole } from "@/lib/auth";
import { saveCalendar } from "@/lib/calendar-db";
import { notifier } from "@/lib/flash";
import { parseLineup, saveLineup } from "@/lib/lineups";
import { parseSchedule, updateSchedule } from "@/lib/match-admin";
import {
  cancelForfeit,
  declareForfeit,
  parseResultat,
  saveResult,
  type ActionResult,
} from "@/lib/match-result";

// Les fonctions de lib/ renvoient { erreur } | { ok }.
const signaler = (r: ActionResult, succes: string) =>
  notifier("erreur" in r ? r.erreur : undefined, succes);

export async function genererCalendrier(f: FormData) {
  const seasonId = Number(f.get("seasonId"));
  const divisionId = Number(f.get("divisionId"));
  await signaler(
    await saveCalendar(seasonId, divisionId),
    "Calendrier généré.",
  );
}

/** Pour useActionState : l'erreur revient au formulaire client sans perdre la saisie. */
export async function enregistrerResultat(
  _prev: ActionResult | null,
  f: FormData,
): Promise<ActionResult> {
  await requireRole("ASSISTANT");
  const v = parseResultat(f);
  const r =
    "erreur" in v ? v : await saveResult(Number(f.get("matchId")), v.data);
  await signaler(r, "Résultat publié. Classement mis à jour.");
  return r;
}

export async function programmer(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("matchId"));
  const v = parseSchedule(f);
  // Case « reporté » rendue seulement pour un match non joué : décochée = reprogrammé.
  if ("data" in v && f.get("programmable"))
    v.data.status = f.get("reporte") ? "POSTPONED" : "SCHEDULED";
  await signaler(
    "erreur" in v ? v : await updateSchedule(id, v.data),
    "Programmation enregistrée.",
  );
}

export async function forfait(f: FormData) {
  await requireRole("ADMIN");
  const id = Number(f.get("matchId"));
  const fautif = f.get("fautif");
  await signaler(
    fautif === "HOME" || fautif === "AWAY"
      ? await declareForfeit(id, fautif)
      : { erreur: "Choisissez le club forfait." },
    "Forfait enregistré.",
  );
}

export async function annulerForfait(f: FormData) {
  const id = Number(f.get("matchId"));
  await signaler(
    await cancelForfeit(id),
    "Forfait annulé : le match est de nouveau programmé.",
  );
}

export async function composer(f: FormData) {
  await requireRole("ASSISTANT");
  const id = Number(f.get("matchId"));
  const v = parseLineup(f);
  await signaler(
    "erreur" in v ? v : await saveLineup(id, v.data),
    "Compositions enregistrées.",
  );
}
