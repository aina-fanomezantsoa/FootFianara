import { Fragment, type ReactNode } from "react";
import { estTexte, type Bloc } from "@/lib/blocs";
import { Section } from "./Blocs";

/** Rend les blocs visibles d'une page dans l'ordre choisi par l'admin. */
export function MiseEnPage({
  blocs,
  contenu,
}: {
  blocs: Bloc[];
  contenu: Record<string, ReactNode>;
}) {
  return blocs
    .filter((b) => !b.masque)
    .map((b) => (
      <Fragment key={b.id}>
        {estTexte(b) ? (
          <Section titre={b.titre ?? ""}>
            <p className="max-w-prose whitespace-pre-line">{b.texte}</p>
          </Section>
        ) : (
          contenu[b.id]
        )}
      </Fragment>
    ));
}
