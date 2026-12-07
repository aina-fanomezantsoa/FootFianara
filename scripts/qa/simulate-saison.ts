// Simule la saison test (D1) : journées 1..PLAYED_DAYS jouées avec composition et événements, le reste reste à venir.
// Usage : npx tsx scripts/qa/simulate-saison.ts [--apply]   (sans --apply : simulation à blanc, aucune écriture)
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { syncSuspensions } from "../../lib/suspensions";

const PLAYED_DAYS = 20;
const apply = process.argv.includes("--apply");
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const rnd = (a: number, b: number) =>
  a + Math.floor(Math.random() * (b - a + 1));
const pick = <T>(xs: T[]) => xs[rnd(0, xs.length - 1)];
const shuffle = <T>(xs: T[]) => [...xs].sort(() => Math.random() - 0.5);
const poisson = (l: number) => {
  let k = 0;
  for (let p = Math.random(), e = Math.exp(-l); p > e; p *= Math.random()) k++;
  return k;
};

type Ev = {
  type: "GOAL" | "OWN_GOAL" | "YELLOW" | "RED" | "SUB";
  minute: number;
  playerId: number;
  assistPlayerId?: number;
  playerInId?: number;
};

async function main() {
  const season = await db.season.findFirstOrThrow({
    where: { name: "Saison test" },
  });
  const matches = await db.match.findMany({
    where: {
      seasonId: season.id,
      matchday: { lte: PLAYED_DAYS },
      status: "SCHEDULED",
    },
    include: {
      lineup: true,
      homeClubSeason: { include: { squad: { include: { player: true } } } },
      awayClubSeason: { include: { squad: { include: { player: true } } } },
    },
    orderBy: [{ matchday: "asc" }, { id: "asc" }],
  });
  const stadium = await db.stadium.findFirstOrThrow();

  const rows: {
    id: number;
    home: number;
    away: number;
    kickoffAt: Date;
    lineup: { playerId: number; isStarter: boolean }[];
    events: Ev[];
  }[] = [];
  for (const m of matches) {
    const side = (
      squad: typeof m.homeClubSeason.squad,
      existing: typeof m.lineup,
    ) => {
      const ids = new Set(squad.map((s) => s.playerId));
      const fixed = existing.filter((l) => ids.has(l.playerId));
      if (fixed.length)
        // composition déjà saisie : on la garde
        return {
          starters: fixed.filter((l) => l.isStarter).map((l) => l.playerId),
          bench: fixed.filter((l) => !l.isStarter).map((l) => l.playerId),
          keep: true,
        };
      const gk = shuffle(squad.filter((s) => s.player.position === "Gardien"));
      const field = shuffle(
        squad.filter((s) => s.player.position !== "Gardien"),
      );
      const starters = [gk[0], ...field.slice(0, 10)].map((s) => s.playerId);
      const bench = squad
        .map((s) => s.playerId)
        .filter((p) => !starters.includes(p));
      return { starters, bench, keep: false };
    };
    const H = side(m.homeClubSeason.squad, m.lineup);
    const A = side(m.awayClubSeason.squad, m.lineup);
    const events: Ev[] = [];
    // remplacements : sortant parmi les titulaires hors gardien, entrant sur le banc
    const subs = (s: typeof H) => {
      const out = shuffle(s.starters.slice(1)).slice(0, rnd(1, 3));
      return out
        .map((o, i) => ({ out: o, in: s.bench[i], minute: rnd(46, 75) }))
        .filter((x) => x.in);
    };
    const sH = subs(H),
      sA = subs(A);
    for (const x of [...sH, ...sA])
      events.push({
        type: "SUB",
        minute: x.minute,
        playerId: x.out,
        playerInId: x.in,
      });
    // acteurs disponibles : titulaires non remplacés, ou entrants (après leur entrée)
    const actors = (s: typeof H, ss: typeof sH) => ({
      pool: [
        ...s.starters.filter((p) => !ss.some((x) => x.out === p)),
        ...ss.map((x) => x.in),
      ],
      subIn: new Map(ss.map((x) => [x.in, x.minute])),
      subOut: new Map(ss.map((x) => [x.out, x.minute])),
      starters: s.starters,
    });
    const aH = actors(H, sH),
      aA = actors(A, sA);
    // minute valide pour un joueur (titulaire : 1..90, entrant : après son entrée, sortant : avant)
    const minuteFor = (a: typeof aH, p: number) =>
      a.subIn.has(p)
        ? rnd(a.subIn.get(p)! + 1, 90)
        : a.subOut.has(p)
          ? rnd(1, a.subOut.get(p)! - 1)
          : rnd(1, 90);
    const pool = (a: typeof aH) => [...a.starters, ...a.subIn.keys()];
    const hg = poisson(1.5),
      ag = poisson(1.1);
    let home = 0,
      away = 0;
    const goal = (scoring: typeof aH, other: typeof aH, forHome: boolean) => {
      if (Math.random() < 0.05) {
        // but contre son camp d'un défenseur de l'autre équipe
        const p = pick(other.pool);
        events.push({
          type: "OWN_GOAL",
          minute: minuteFor(other, p),
          playerId: p,
        });
      } else {
        const p = pick(scoring.pool);
        const mates = scoring.pool.filter((q) => q !== p);
        const e: Ev = {
          type: "GOAL",
          minute: minuteFor(scoring, p),
          playerId: p,
        };
        if (Math.random() < 0.7) {
          const q = pick(mates);
          // le passeur doit être sur le terrain à la minute du but
          const ok = (a: typeof aH, x: number, min: number) =>
            (!a.subIn.has(x) || a.subIn.get(x)! < min) &&
            (!a.subOut.has(x) || a.subOut.get(x)! > min);
          if (ok(scoring, q, e.minute)) e.assistPlayerId = q;
        }
        events.push(e);
      }
      forHome ? home++ : away++;
    };
    for (let i = 0; i < hg; i++) goal(aH, aA, true);
    for (let i = 0; i < ag; i++) goal(aA, aH, false);
    for (const a of [aH, aA]) {
      for (let i = rnd(0, 3); i > 0; i--) {
        const p = pick(pool(a));
        events.push({ type: "YELLOW", minute: minuteFor(a, p), playerId: p });
      }
      if (Math.random() < 0.04) {
        const p = pick(pool(a));
        events.push({ type: "RED", minute: minuteFor(a, p), playerId: p });
      }
    }
    // un joueur ne reçoit qu'un seul rouge et pas de jaune supplémentaire incohérent : on garde tel quel (BR-32 gère double jaune = rouge)
    // cohérence : les compteurs de buts doivent égaler le score (csc compté pour l'adversaire)
    // les buts ont été incrémentés via forHome, mais un csc est enregistré côté adverse : le score reste home/away.
    events.sort((x, y) => x.minute - y.minute);
    const squadH = new Set(m.homeClubSeason.squad.map((s) => s.playerId));
    let gh = 0,
      ga = 0;
    for (const e of events) {
      const isHome = squadH.has(e.playerId);
      if (e.type === "GOAL") isHome ? gh++ : ga++;
      if (e.type === "OWN_GOAL") isHome ? ga++ : gh++;
    }
    if (gh !== home || ga !== away)
      throw new Error(`Incohérence score match ${m.id}`);
    const lineup = [
      ...(H.keep
        ? []
        : [
            ...H.starters.map((p) => ({ playerId: p, isStarter: true })),
            ...H.bench.map((p) => ({ playerId: p, isStarter: false })),
          ]),
      ...(A.keep
        ? []
        : [
            ...A.starters.map((p) => ({ playerId: p, isStarter: true })),
            ...A.bench.map((p) => ({ playerId: p, isStarter: false })),
          ]),
    ];
    // journées passées, une par semaine, la journée PLAYED_DAYS à la date du match 25 (2026-11-18)
    const kickoffAt = new Date(
      Date.UTC(2026, 10, 18, 15 + (m.id % 4)) -
        (PLAYED_DAYS - m.matchday) * 7 * 864e5,
    );
    rows.push({ id: m.id, home, away, kickoffAt, lineup, events });
  }
  const tot = rows.reduce(
    (a, r) => ({
      g: a.g + r.home + r.away,
      e: a.e + r.events.length,
      l: a.l + r.lineup.length,
    }),
    { g: 0, e: 0, l: 0 },
  );
  console.log(
    `${rows.length} matchs à jouer, ${tot.g} buts, ${tot.e} événements, ${tot.l} lignes de composition`,
  );
  if (!apply)
    return console.log(
      "Simulation à blanc : rien n'a été écrit (relancer avec --apply).",
    );

  // Lots uniques (peu d'allers-retours réseau) dans une seule transaction.
  await db.$transaction(
    async (tx) => {
      await tx.matchEvent.deleteMany({
        where: { matchId: { in: rows.map((r) => r.id) } },
      });
      await tx.matchEvent.createMany({
        data: rows.flatMap((r) =>
          r.events.map((e) => ({
            matchId: r.id,
            type: e.type,
            minute: e.minute,
            playerId: e.playerId,
            assistPlayerId: e.assistPlayerId ?? null,
            playerInId: e.playerInId ?? null,
          })),
        ),
      });
      await tx.lineup.createMany({
        data: rows.flatMap((r) =>
          r.lineup.map((l) => ({ matchId: r.id, ...l })),
        ),
        skipDuplicates: true,
      });
      await tx.$executeRaw`UPDATE "Match" m SET "homeGoals" = v.h, "awayGoals" = v.a, status = 'PLAYED', "kickoffAt" = v.k, "stadiumId" = ${stadium.id}, "updatedAt" = now()
      FROM unnest(${rows.map((r) => r.id)}::int[], ${rows.map((r) => r.home)}::int[], ${rows.map((r) => r.away)}::int[], ${rows.map((r) => r.kickoffAt)}::timestamp[]) AS v(id, h, a, k) WHERE m.id = v.id`;
    },
    { timeout: 120000 },
  );
  await syncSuspensions(season.id);
  console.log("OK : saison simulée, suspensions recalculées.");
}
main().finally(() => db.$disconnect());
