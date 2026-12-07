import { Alerte, Champ } from "@/app/_components/Champ";
import { DepotImage } from "@/app/_components/DepotImage";
import { Button } from "@/app/_components/ui/Button";
import { requireRole } from "@/lib/auth";
import { uploadActif } from "@/lib/images";
import { reglagesHero } from "@/lib/public";
import { modifierHero } from "./actions";

export default async function PageAccueil({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  await requireRole("ADMIN");
  const { erreur } = await searchParams;
  const hero = await reglagesHero();
  return (
    <main className="mx-auto max-w-2xl p-4 sm:p-6">
      <h1 className="title-sport mb-4 text-xl">Page d&apos;accueil</h1>
      <Alerte>{erreur}</Alerte>
      <form action={modifierHero} className="grid gap-4">
        <DepotImage
          name="heroImage"
          label="Photo de fond (verticale ou carrée conseillée)"
          url={hero.heroImage}
          desactive={!uploadActif()}
        />
        <Champ
          label="Titre sous la photo (vide : nom de la saison)"
          name="heroTitre"
          defaultValue={hero.heroTitre}
          maxLength={60}
        />
        <Champ
          label="Petit paragraphe (vide : texte par défaut)"
          name="heroTexte"
          defaultValue={hero.heroTexte}
          maxLength={200}
        />
        <Button type="submit">Enregistrer</Button>
      </form>
    </main>
  );
}
