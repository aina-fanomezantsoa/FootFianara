import { describe, expect, it } from "vitest";
import { deplacer, lireBlocs } from "../../lib/blocs";

const ids = (b: { id: string }[]) => b.map((x) => x.id);

describe("blocs", () => {
  it("sans réglage ou réglage illisible : ordre par défaut", () => {
    const defaut = ["actualites", "prochains", "resultats"];
    expect(ids(lireBlocs("accueil"))).toEqual(defaut);
    expect(ids(lireBlocs("accueil", "{oups"))).toEqual(defaut);
    expect(ids(lireBlocs("accueil", "[null]"))).toEqual(defaut);
  });
  it("garde l'ordre et les textes, ignore l'inconnu, complète le manque", () => {
    const valeur = JSON.stringify([
      { id: "texte-1", titre: "Avis" },
      { id: "resultats", masque: true },
      { id: "equipes" },
    ]);
    const blocs = lireBlocs("accueil", valeur);
    expect(ids(blocs)).toEqual([
      "texte-1",
      "resultats",
      "actualites",
      "prochains",
    ]);
    expect(blocs[1].masque).toBe(true);
  });
  it("déplacer : échange avec le voisin, rien en bout de liste", () => {
    const b = [{ id: "a" }, { id: "b" }];
    expect(ids(deplacer(b, "b", -1))).toEqual(["b", "a"]);
    expect(deplacer(b, "a", -1)).toBe(b);
    expect(deplacer(b, "z", 1)).toBe(b);
  });
});
