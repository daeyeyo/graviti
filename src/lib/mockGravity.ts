import type { GravityPoll } from "@/types/cosmo";

export const MOCK_COMO_BALANCES: Record<string, number> = {
  tripleS: 48,
  ARTMS: 22,
  idntt: 15,
};

export function createMockGravityPolls(nowMs: number = Date.now()): GravityPoll[] {
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  return [
    {
      id: "grav-triples-grand-01",
      title: "ASSEMBLE26 Title Track Selection (Final Round)",
      description:
        "Choose the next tripleS full-group title track demo. Cast COMO toward your preferred sound direction before the final lock.",
      artist: "tripleS",
      type: "Grand",
      status: "live",
      startsAt: new Date(nowMs - 14 * hour).toISOString(),
      endsAt: new Date(nowMs + 1 * day + 6 * hour + 25 * 60 * 1000).toISOString(),
      totalComoUsed: 184_520,
      votesRevealed: true,
      candidates: [
        {
          id: "cand-song-a",
          title: "Track A — Midnight Orbital",
          description: "Synth-driven hyper-pop with shimmering bassline & chant hook",
          accentColor: "#8b5cf6",
          voteCount: 98_410,
          sharePercent: 53.3,
        },
        {
          id: "cand-song-b",
          title: "Track B — Velvet Eclipse",
          description: "Atmospheric UK garage beat with layered vocal harmonies",
          accentColor: "#ec4899",
          voteCount: 54_290,
          sharePercent: 29.4,
        },
        {
          id: "cand-song-c",
          title: "Track C — Prism Signal",
          description: "High-tempo electro-rock anthem with guitar breakdown",
          accentColor: "#38bdf8",
          voteCount: 31_820,
          sharePercent: 17.3,
        },
      ],
    },
    {
      id: "grav-artms-event-02",
      title: "Lunar Club Tour — Encore City Stage Concept",
      description:
        "Vote on the special stage unit arrangement & styling theme for the upcoming ARTMS encore broadcast.",
      artist: "ARTMS",
      type: "Event",
      status: "live",
      startsAt: new Date(nowMs - 6 * hour).toISOString(),
      endsAt: new Date(nowMs + 18 * hour + 42 * 60 * 1000).toISOString(),
      totalComoUsed: 62_140,
      votesRevealed: true,
      candidates: [
        {
          id: "cand-artms-1",
          title: "Silver Wing Acoustic Rearrange",
          description: "Live strings & stripped-back vocal showcase",
          accentColor: "#a855f7",
          voteCount: 36_880,
          sharePercent: 59.3,
        },
        {
          id: "cand-artms-2",
          title: "Neon Noir Dance Medley",
          description: "Extended choreography break with laser stage visuals",
          accentColor: "#f43f5e",
          voteCount: 25_260,
          sharePercent: 40.7,
        },
      ],
    },
    {
      id: "grav-idntt-event-03",
      title: "Debut Unit Fandom Name Shortlist",
      description:
        "Tallies remain sealed until voting closes to keep the final reveal fair for all idntt supporters.",
      artist: "idntt",
      type: "Event",
      status: "live",
      startsAt: new Date(nowMs - 2 * hour).toISOString(),
      endsAt: new Date(nowMs + 2 * day + 4 * hour).toISOString(),
      totalComoUsed: 19_400,
      votesRevealed: false,
      candidates: [
        {
          id: "cand-idntt-1",
          title: "KINETIC",
          description: "Symbolizing forward motion and shared identity",
          accentColor: "#6366f1",
          voteCount: 0,
        },
        {
          id: "cand-idntt-2",
          title: "VERGE",
          description: "Standing together at the edge of a new era",
          accentColor: "#14b8a6",
          voteCount: 0,
        },
        {
          id: "cand-idntt-3",
          title: "AURA",
          description: "Resonant light surrounding the core team",
          accentColor: "#f59e0b",
          voteCount: 0,
        },
      ],
    },
    // Past Results Archive
    {
      id: "grav-archive-triples-hatch",
      title: "Visionary Vision — Main Concept Direction",
      description:
        "Determined the dance-focused dimension unit aesthetic and lead visual framing.",
      artist: "tripleS",
      type: "Grand",
      status: "ended",
      startsAt: "2026-08-10T00:00:00.000Z",
      endsAt: "2026-08-14T00:00:00.000Z",
      totalComoUsed: 412_900,
      votesRevealed: true,
      winnerCandidateId: "cand-arch-vv-1",
      candidates: [
        {
          id: "cand-arch-vv-1",
          title: "Boyish Monochrome Suit",
          description: "Sharp tailored silhouettes & synchronized performance",
          accentColor: "#8b5cf6",
          voteCount: 241_500,
          sharePercent: 58.5,
        },
        {
          id: "cand-arch-vv-2",
          title: "Cyber Street Techwear",
          description: "Futuristic layered utility styling",
          accentColor: "#38bdf8",
          voteCount: 171_400,
          sharePercent: 41.5,
        },
      ],
    },
    {
      id: "grav-archive-artms-lightstick",
      title: "Official Lightstick Crest Engraving",
      description:
        "Selected the final emblem etched inside the ARTMS lens core.",
      artist: "ARTMS",
      type: "Event",
      status: "ended",
      startsAt: "2026-06-02T00:00:00.000Z",
      endsAt: "2026-06-05T00:00:00.000Z",
      totalComoUsed: 128_750,
      votesRevealed: true,
      winnerCandidateId: "cand-arch-artms-2",
      candidates: [
        {
          id: "cand-arch-artms-1",
          title: "Crescent Bow",
          description: "Minimalist single-line crescent emblem",
          accentColor: "#ec4899",
          voteCount: 51_120,
          sharePercent: 39.7,
        },
        {
          id: "cand-arch-artms-2",
          title: "Five-Star Orbit Crest",
          description: "Interlocking five-point orbital ring",
          accentColor: "#a78bfa",
          voteCount: 77_630,
          sharePercent: 60.3,
        },
      ],
    },
    {
      id: "grav-archive-idntt-intro",
      title: "Pre-Debut Teaser Filming Location",
      description:
        "Decided the backdrop for idntt's opening performance film.",
      artist: "idntt",
      type: "Event",
      status: "ended",
      startsAt: "2026-09-18T00:00:00.000Z",
      endsAt: "2026-09-20T00:00:00.000Z",
      totalComoUsed: 44_200,
      votesRevealed: true,
      winnerCandidateId: "cand-arch-idntt-1",
      candidates: [
        {
          id: "cand-arch-idntt-1",
          title: "Brutalist Concrete Hangar",
          description: "Monolithic industrial warehouse with stark spotlighting",
          accentColor: "#6366f1",
          voteCount: 28_730,
          sharePercent: 65.0,
        },
        {
          id: "cand-arch-idntt-2",
          title: "Rooftop Twilight Helipad",
          description: "City skyline dusk panoramic shoot",
          accentColor: "#10b981",
          voteCount: 15_470,
          sharePercent: 35.0,
        },
      ],
    },
  ];
}
