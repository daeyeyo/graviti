import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Coins,
  Grid2x2,
  Sparkles,
  Vote,
} from "lucide-react";

const GRAVITY_FEATURES = [
  {
    title: "Event & Grand Gravity Polls",
    description:
      "Participate in unit, song, and fandom governance votes with live candidate breakdowns and countdown timers.",
    icon: Vote,
  },
  {
    title: "COMO Balance & Receipt Tracking",
    description:
      "Monitor per-artist COMO balances and inspect GravityVoteReceipt transaction hashes directly inside Graviti.",
    icon: Coins,
  },
  {
    title: "Real-Time Distribution Analytics",
    description:
      "Visualize vote share percentages and historical Gravity outcomes powered by cosmoClient.gravity.",
    icon: BarChart3,
  },
];

const UPCOMING_SHELL_MODULES = [
  {
    title: "Grid Module",
    detail: "Track season completion slots and Special Objekt reward claims.",
    icon: Grid2x2,
  },
  {
    title: "Activity Feed",
    detail: "Unified timeline for mints, transfers, Grid completions, and live broadcasts.",
    icon: Activity,
  },
];

export default function GravityStubPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="graviti-card graviti-violet-glow rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/35 bg-violet-500/15 px-3 py-1 text-xs font-medium text-violet-200">
            <Sparkles className="h-3.5 w-3.5" />
            Phase 3 Module — Coming Soon
          </span>
          <span className="rounded-full border border-white/[0.08] bg-[#09090b] px-2.5 py-1 font-mono text-[11px] text-zinc-400">
            src/lib/cosmoClient.ts → gravity
          </span>
        </div>

        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
          Gravity Voting
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
          Built on the shared{" "}
          <code className="rounded bg-white/[0.06] px-1.5 py-0.5 text-zinc-200">
            CosmoClient
          </code>{" "}
          adapter and Zustand session store, Gravity Voting will plug straight
          into the navigation rail alongside Grid and Activity Feed without
          touching the core app shell.
        </p>

        <div className="mt-6">
          <Link
            href="/live"
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
          >
            <span>Return to Live Theater</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {GRAVITY_FEATURES.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="graviti-card-interactive rounded-2xl p-5"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-500/25 bg-violet-500/12 text-violet-300">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="mt-3.5 text-sm font-semibold text-zinc-100">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                {item.description}
              </p>
            </div>
          );
        })}
      </section>

      <section className="graviti-card rounded-2xl p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Next Plug-In Modules on Roadmap
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {UPCOMING_SHELL_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-[#09090b] p-3.5"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] text-zinc-400">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-200">
                    {mod.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
                    {mod.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
