// Mise en page des pages publiques : ordre, blocs masqués et blocs de texte, un JSON par page dans Setting.

export const PAGES = {
  accueil: {
    label: "Accueil",
    path: "/",
    blocs: ["actualites", "prochains", "resultats"],
  },
  ligue: {
    label: "Ligue",
    path: "/ligue",
    blocs: ["prochains", "resultats", "equipes", "classement", "buteurs"],
  },
  section: {
    label: "Section",
    path: "/section",
    blocs: ["prochains", "resultats", "equipes", "classement", "buteurs"],
  },
};
export type Page = keyof typeof PAGES;
export const estPage = (p: string): p is Page => Object.hasOwn(PAGES, p);
export const clePage = (p: Page) => `blocs:${p}`;

export const NOMS: Record<string, string> = {
  actualites: "Actualités",
  prochains: "Prochains matchs",
  resultats: "Derniers résultats",
  equipes: "Équipes",
  classement: "Classement",
  buteurs: "Meilleurs buteurs",
};

export type Bloc = {
  id: string;
  masque?: boolean;
  // Renseignés pour les seuls blocs de texte (id « texte-… »).
  titre?: string;
  texte?: string;
};
export const estTexte = (b: Bloc) => b.id.startsWith("texte-");

/** Blocs enregistrés ; les blocs de la page absents du réglage sont ajoutés à la fin. */
export function lireBlocs(page: Page, valeur?: string): Bloc[] {
  let lus: Bloc[] = [];
  try {
    const json: unknown = JSON.parse(valeur ?? "[]");
    if (Array.isArray(json)) lus = json;
  } catch {
    // Réglage illisible : mise en page par défaut.
  }
  const connus = PAGES[page].blocs;
  const gardes = lus.filter(
    (b) => typeof b?.id === "string" && (estTexte(b) || connus.includes(b.id)),
  );
  const manquants = connus
    .filter((id) => !gardes.some((b) => b.id === id))
    .map((id) => ({ id }));
  return [...gardes, ...manquants];
}

/** Échange le bloc avec son voisin ; sans effet en bout de liste ou si l'id est inconnu. */
export function deplacer(blocs: Bloc[], id: string, sens: -1 | 1): Bloc[] {
  const i = blocs.findIndex((b) => b.id === id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= blocs.length) return blocs;
  const copie = [...blocs];
  [copie[i], copie[j]] = [copie[j], copie[i]];
  return copie;
}
