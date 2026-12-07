// Notification de l'administration : l'action serveur pose un cookie, le layout admin l'affiche.
import { cookies } from "next/headers";

export type Flash = { id: number; texte: string; erreur: boolean };

export async function notifier(
  erreur: string | undefined,
  succes = "Action effectuée.",
) {
  const flash: Flash = {
    id: Date.now(),
    texte: erreur || succes,
    erreur: Boolean(erreur),
  };
  // Lisible en JS : le composant efface le cookie une fois le message affiché.
  (await cookies()).set("flash", JSON.stringify(flash), {
    path: "/admin",
    maxAge: 60,
    sameSite: "lax",
  });
}

export async function lireFlash(): Promise<Flash | null> {
  try {
    return JSON.parse((await cookies()).get("flash")?.value ?? "null");
  } catch {
    return null;
  }
}
