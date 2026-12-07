import { Alerte, Champ } from "@/app/_components/Champ";
import { Tabs } from "@/app/_components/public/Blocs";
import { Button } from "@/app/_components/ui/Button";
import { requireRole } from "@/lib/auth";
import { estPage, estTexte, NOMS, PAGES, type Bloc } from "@/lib/blocs";
import { blocsPage } from "@/lib/public";
import {
  ajouterTexte,
  basculer,
  descendre,
  modifierTexte,
  monter,
  supprimerTexte,
} from "./actions";

function ChampsTexte({ bloc }: { bloc?: Bloc }) {
  return (
    <>
      <Champ
        label="Titre"
        name="titre"
        defaultValue={bloc?.titre}
        maxLength={60}
        required
      />
      <label className="grid gap-1 text-sm">
        <span className="text-muted">Texte</span>
        <textarea
          name="texte"
          defaultValue={bloc?.texte}
          maxLength={1000}
          rows={4}
          required
          className="w-full rounded-sm border border-border bg-background p-2 text-foreground"
        />
      </label>
    </>
  );
}

export default async function MiseEnPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; erreur?: string }>;
}) {
  await requireRole("ADMIN");
  const { page: param, erreur } = await searchParams;
  const page = param && estPage(param) ? param : "accueil";
  const blocs = await blocsPage(page);
  const cache = (id: string) => (
    <>
      <input type="hidden" name="page" value={page} />
      <input type="hidden" name="id" value={id} />
    </>
  );
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
      <h1 className="title-sport text-xl">Mise en page</h1>
      <Alerte>{erreur}</Alerte>
      <Tabs
        ariaLabel="Page à organiser"
        active={PAGES[page].label}
        items={Object.entries(PAGES).map(([cle, p]) => ({
          label: p.label,
          href: `/admin/pages?page=${cle}`,
        }))}
      />
      <ol className="space-y-2">
        {blocs.map((b, i) => {
          const nom = estTexte(b) ? `Texte : ${b.titre}` : NOMS[b.id];
          return (
            <li
              key={b.id}
              className="space-y-2 rounded-md border border-border bg-surface p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`font-semibold ${b.masque ? "text-muted line-through" : ""}`}
                >
                  {nom}
                </span>
                <form className="flex gap-2">
                  {cache(b.id)}
                  <Button
                    type="submit"
                    variant="secondary"
                    formAction={monter}
                    disabled={i === 0}
                    aria-label={`Monter ${nom}`}
                  >
                    ↑
                  </Button>
                  <Button
                    type="submit"
                    variant="secondary"
                    formAction={descendre}
                    disabled={i === blocs.length - 1}
                    aria-label={`Descendre ${nom}`}
                  >
                    ↓
                  </Button>
                  <Button
                    type="submit"
                    variant="secondary"
                    formAction={basculer}
                    aria-label={`${b.masque ? "Afficher" : "Masquer"} ${nom}`}
                  >
                    {b.masque ? "Afficher" : "Masquer"}
                  </Button>
                </form>
              </div>
              {estTexte(b) && (
                <details>
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm text-muted">
                    Modifier le texte
                  </summary>
                  <form action={modifierTexte} className="grid gap-3">
                    {cache(b.id)}
                    <ChampsTexte bloc={b} />
                    <Button type="submit">Enregistrer</Button>
                  </form>
                  <form action={supprimerTexte} className="mt-2">
                    {cache(b.id)}
                    <Button type="submit" variant="secondary">
                      Supprimer ce bloc
                    </Button>
                  </form>
                </details>
              )}
            </li>
          );
        })}
      </ol>
      <h2 className="title-sport text-lg">Ajouter un bloc de texte</h2>
      <form action={ajouterTexte} className="grid gap-3">
        <input type="hidden" name="page" value={page} />
        <ChampsTexte />
        <Button type="submit">Ajouter</Button>
      </form>
    </main>
  );
}
