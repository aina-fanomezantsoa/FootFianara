import type { Metadata } from "next";
import { CalendrierVide, EmptyState } from "@/app/_components/public/Blocs";
import { PageDivision } from "@/app/_components/public/PageDivision";
import { blocsPage, divisions, saisonEnCours } from "@/lib/public";

export const metadata: Metadata = {
  title: "Ligue",
  description:
    "Ligue de Fianarantsoa : prochains matchs, résultats, classement et équipes.",
};

export default async function Ligue() {
  const [saison, divs, blocs] = await Promise.all([
    saisonEnCours(),
    divisions(),
    blocsPage("ligue"),
  ]);
  const division = divs.find((d) => d.ligue);
  return (
    <>
      <h1 className="title-sport text-3xl sm:text-4xl">
        Ligue
        {saison && division && (
          <span className="block text-base text-muted">
            {division.name} · {saison.name}
          </span>
        )}
      </h1>
      {!saison ? (
        <CalendrierVide />
      ) : !division ? (
        <EmptyState title="N'a pas encore commencé" />
      ) : (
        <PageDivision saisonId={saison.id} division={division} blocs={blocs} />
      )}
    </>
  );
}
