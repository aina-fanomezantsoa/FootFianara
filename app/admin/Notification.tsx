"use client";

import { useEffect, useState } from "react";
import type { Flash } from "@/lib/flash";

/** Pop-up de résultat d'action. Le succès disparaît seul, l'erreur reste jusqu'à fermeture. */
export function Notification({ flash }: { flash: Flash | null }) {
  // Gardé en état : le message reste affiché après l'effacement du cookie.
  const [message, setMessage] = useState(flash);
  const [ferme, setFerme] = useState(0);
  if (flash && flash.id !== message?.id) setMessage(flash);

  useEffect(() => {
    if (!message) return;
    document.cookie = "flash=; Max-Age=0; Path=/admin";
    if (message.erreur) return;
    const t = setTimeout(() => setFerme(message.id), 4000);
    return () => clearTimeout(t);
  }, [message]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-3"
    >
      {message && message.id !== ferme && (
        <div
          key={message.id}
          role={message.erreur ? "alert" : "status"}
          className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-md border-2 bg-surface p-3 text-foreground shadow-lg ${message.erreur ? "border-red-600" : "border-green-600"}`}
        >
          <span
            aria-hidden
            className={`text-lg font-bold ${message.erreur ? "text-red-600" : "text-green-600"}`}
          >
            {message.erreur ? "!" : "✓"}
          </span>
          <p className="min-w-0 flex-1 font-semibold">{message.texte}</p>
          <button
            type="button"
            onClick={() => setFerme(message.id)}
            aria-label="Fermer la notification"
            className="size-11 shrink-0 text-xl"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
