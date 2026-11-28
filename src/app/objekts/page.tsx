import Link from "next/link";
import {
  ArrowRight,
  Database,
  Filter,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const PLANNED_CAPABILITIES = [
  {
    title: "High-Density Photocard Vault",
    description:
      "Browse your full tripleS, ARTMS, and idntt Objekt collection with instant client-side search and holographic foil preview.",
    icon: Layers,
  },
  {
    title: "Season, Class & Member Filters",
    description:
      "Filter across Atom01–Ever01 seasons, First/Special/Double/Premier classes, and serial ranges without pagination lag.",
    icon: Filter,
  },
  {
    title: "Mint & Serial Inspector",
    description:
      "Inspect tokenId metadata, collection numbers, transferability status, and direct blockchain explorer links.",
    icon: Database,
  },
  {
    title: "Adapter-Ready Sync",
    description:
      "Wired directly to cosmoClient.objekts.listOwned() and typed Objekt interfaces so Phase 2 plugs in cleanly.",
    icon: ShieldCheck,
  },
];

export default function ObjektsStubPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="graviti-card graviti-violet-glow relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/35 bg-violet-500/15 px-3 py-1 text-xs font-medium text-violet-200">
            <Sparkles className="h-3.5 w-3.5" />
            Phase 2 Module — Coming Soon
          </span>
          <span className="rounded-full border border-white/[0.08] bg-[#09090b] px-2.5 py-1 font-mono text-[11px] text-zinc-400">
            src/lib/cosmoClient.ts → objekts
          </span>
        </div>

        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
          Objekts Binder
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
          Graviti&apos;s modular shell and typed{" "}
          <code className="rounded bg-white/[0.06] px-1.5 py-0.5 text-zinc-200">
            Objekt
          </code>{" "}
          adapter layer are already in place. Phase 2 will unlock the full
          desktop-grade digital photocard binder, collection matrix, and batch
          transfer tools.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/live"
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
          >
            <span>Open Live Theater</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/gravity"
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#09090b] px-4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.2] hover:text-white"
          >
            <span>Preview Phase 3: Gravity</span>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {PLANNED_CAPABILITIES.map((item) => {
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
    </div>
  );
}
