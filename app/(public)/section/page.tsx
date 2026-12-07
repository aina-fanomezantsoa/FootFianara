import type { Metadata } from "next";
import {
  CalendrierVide,
  DivisionTabs,
  EmptyState,
} from "@/app/_components/public/Blocs";
import { PageDivision } from "@/app/_components/public/PageDivision";
import {
  blocsPage,
  choisirDivision,
  divisions,
  saisonEnCours,
} from "@/lib/public";

export const metadata: Metadata = {
  title: "Section",
  description: "Les autres championnats de Fianarantsoa.",
};

export default async function SectionPage({
  searchParams,
}: PageProps<"/section">) {
  const { division: param } = await searchParams;
  const [saison, divs, blocs] = await Promise.all([
    saisonEnCours(),
    divisions(),
    blocsPage("section"),
  ]);
  const autres = divs.filter((d) => !d.ligue);
  const division = choisirDivision(autres, String(param ?? ""));
  return (
    <>
      <h1 className="title-sport text-3xl sm:text-4xl">
        Section
        {saison && division && (
          <span className="block text-base text-muted">
            {division.name} · {saison.name}
          </span>
        )}
      </h1>
      {!division ? (
        <EmptyState title="N'a pas encore commencé" />
      ) : (
        <>
          <DivisionTabs
            divisions={autres}
            active={division.name}
            path="/section"
          />
          {saison ? (
            <PageDivision
              saisonId={saison.id}
              division={division}
              blocs={blocs}
            />
          ) : (
            <CalendrierVide />
          )}
        </>
      )}
    </>
  );
}
