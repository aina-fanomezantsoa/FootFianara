import Link from "next/link";
import { ButtonLink } from "@/app/_components/ui/Button";
import type { Bloc } from "@/lib/blocs";
import {
  clubsDivision,
  derniersResultats,
  prochainsMatchs,
} from "@/lib/public";
import { getStandings } from "@/lib/standings-db";
import { getTopScorers } from "@/lib/stats";
import { EmptyState, Section } from "./Blocs";
import { ClubCrest } from "./ClubCrest";
import { StatList } from "./Joueurs";
import { MatchList } from "./MatchCard";
import { MiseEnPage } from "./MiseEnPage";
import { StandingsTable, zones } from "./StandingsTable";

/** Blocs d'une division, communs aux pages Ligue et Section. */
export async function PageDivision({
  saisonId,
  division,
  blocs,
}: {
  saisonId: number;
  division: { id: number; name: string };
  blocs: Bloc[];
}) {
  const where = { seasonId: saisonId, divisionId: division.id };
  const query = `?division=${encodeURIComponent(division.name)}`;
  const visible = (id: string) => blocs.some((b) => b.id === id && !b.masque);
  const [prochains, resultats, clubs, classement, buteurs] = await Promise.all([
    visible("prochains") ? prochainsMatchs(where, 3) : [],
    visible("resultats") ? derniersResultats(where, 3) : [],
    visible("equipes") ? clubsDivision(saisonId, division.id) : [],
    visible("classement") ? getStandings(saisonId, division.id) : [],
    visible("buteurs") ? getTopScorers({ ...where, limit: 5 }) : [],
  ]);
  const [promotion, relegation] = zones(division.name);
  return (
    <MiseEnPage
      blocs={blocs}
      contenu={{
        prochains: (
          <Section
            titre="Prochains matchs"
            lien={{ label: "Calendrier", href: `/matchs${query}` }}
          >
            {prochains.length ? (
              <MatchList matchs={prochains} />
            ) : (
              <EmptyState title="Aucun match programmé" />
            )}
          </Section>
        ),
        resultats: (
          <Section titre="Derniers résultats">
            {resultats.length ? (
              <MatchList matchs={resultats} />
            ) : (
              <EmptyState title="Aucun résultat pour l'instant" />
            )}
          </Section>
        ),
        equipes: (
          <Section titre="Équipes">
            {clubs.length ? (
              <>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {clubs.slice(0, 8).map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/clubs/${c.id}`}
                        className="flex h-full min-h-11 items-center gap-2 rounded-md border border-border bg-surface p-2 transition-colors hover:border-foreground"
                      >
                        <ClubCrest
                          shortName={c.shortName}
                          logoUrl={c.logoUrl}
                          size={32}
                        />
                        <span className="line-clamp-2 text-sm font-semibold">
                          {c.name}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <ButtonLink
                  variant="secondary"
                  className="w-full"
                  href={`/clubs${query}`}
                >
                  Voir toutes les équipes
                </ButtonLink>
              </>
            ) : (
              <EmptyState title="Aucun club inscrit dans cette division" />
            )}
          </Section>
        ),
        classement: (
          <Section
            titre="Classement"
            lien={{ label: "Complet", href: `/classement${query}` }}
          >
            {classement.length ? (
              <StandingsTable
                rows={classement}
                compact
                limit={5}
                promotion={promotion}
                relegation={relegation}
              />
            ) : (
              <EmptyState title="Aucun club inscrit dans cette division" />
            )}
          </Section>
        ),
        buteurs: (
          <Section
            titre="Meilleurs buteurs"
            lien={{ label: "Statistiques", href: `/statistiques${query}` }}
          >
            <StatList
              unit="buts"
              rows={buteurs.map((r) => ({ ...r, value: r.goals }))}
            />
          </Section>
        ),
      }}
    />
  );
}
