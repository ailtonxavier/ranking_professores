"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search, ArrowLeft, GitCompareArrows } from "lucide-react";
import { fetchDocente, fetchDocentes } from "@/lib/api";
import type { Docente, DocenteDetail } from "@/types/docente";
import { formatTitleCase } from "@/lib/format";
import { ScoreRing } from "@/components/ScoreRing";

function DocentePicker({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: DocenteDetail | null;
  onSelect: (siape: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Docente[]>([]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetchDocentes({ q: query, limit: 6 });
        setResults(res.items);
      } catch (e) {
        console.error(e);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-5 shadow-xl">
      <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
        {label}
      </span>

      <div className="relative mt-2.5">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nome ou SIAPE..."
          className="w-full rounded-xl border border-white/[0.12] bg-[#131a29] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
        {results.length > 0 && (
          <div className="absolute z-20 mt-1.5 w-full rounded-xl border border-white/[0.12] bg-[#131a29] shadow-2xl divide-y divide-white/[0.06]">
            {results.map((r) => (
              <button
                key={r.siape}
                type="button"
                onClick={() => {
                  onSelect(r.siape);
                  setQuery("");
                  setResults([]);
                }}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs hover:bg-white/[0.06]"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-white">
                    {formatTitleCase(r.nome)}
                  </p>
                  <p className="truncate text-slate-400">
                    {formatTitleCase(r.lotacao)}
                  </p>
                </div>
                <span className="ml-2 shrink-0 font-bold tabular-nums text-emerald-400">
                  {(r.nota_objetiva / 100).toFixed(2)} ({r.nota_objetiva.toFixed(2)})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selected ? (
        <div className="mt-4 flex items-center gap-3.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5">
          <div className="min-w-0 flex-1">
            <Link
              href={`/docentes/${selected.siape}`}
              className="block truncate text-sm font-bold text-white hover:text-sky-400"
            >
              {formatTitleCase(selected.nome)}
            </Link>
            <p className="truncate text-xs text-slate-400">
              {formatTitleCase(selected.lotacao)} ({selected.lotacao_stats.total_na_lotacao} doc.) · #{selected.rank_geral} Geral ·{" "}
              {selected.anos_ufrn.toFixed(2)}a UFRN
            </p>
            <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-emerald-400">
              {selected.nota_objetiva.toFixed(2)} / 1000 pts · Admissão {selected.admissao}
            </p>
          </div>
          <ScoreRing score={selected.nota_objetiva} size={54} />
        </div>
      ) : (
        <p className="mt-4 text-xs text-slate-500">
          Pesquise acima para selecionar um docente.
        </p>
      )}
    </div>
  );
}

function CompararContent() {
  const searchParams = useSearchParams();
  const initialA = searchParams.get("a") || "";
  const initialB = searchParams.get("b") || "";

  const [docA, setDocA] = useState<DocenteDetail | null>(null);
  const [docB, setDocB] = useState<DocenteDetail | null>(null);

  const loadDoc = async (siape: string, setter: (d: DocenteDetail) => void) => {
    if (!siape) return;
    try {
      const res = await fetchDocente(siape);
      setter(res);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (initialA) loadDoc(initialA, setDocA);
    if (initialB) loadDoc(initialB, setDocB);
  }, [initialA, initialB]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao ranking
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
          <GitCompareArrows className="h-7 w-7 text-sky-400" />
          Comparador de Docentes
        </h1>
        <p className="text-sm text-slate-400">
          Compare dois professores da UFRN lado a lado em todos os 5 eixos da
          pontuação.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <DocentePicker
          label="Docente A"
          selected={docA}
          onSelect={(siape) => loadDoc(siape, setDocA)}
        />
        <DocentePicker
          label="Docente B"
          selected={docB}
          onSelect={(siape) => loadDoc(siape, setDocB)}
        />
      </div>

      {docA && docB && (() => {
        const leaderIsA = docA.rank_geral <= docB.rank_geral;
        const leader = leaderIsA ? docA : docB;
        const runner = leaderIsA ? docB : docA;
        const totalDiff = Math.abs(docA.nota_objetiva - docB.nota_objetiva);
        const diffs = docA.score_breakdown.map((itemA, idx) => {
          const itemB = docB.score_breakdown[idx];
          const leaderPts = leaderIsA ? itemA.pontos : itemB.pontos;
          const runnerPts = leaderIsA ? itemB.pontos : itemA.pontos;
          return {
            criterio: itemA.criterio,
            delta: Number((leaderPts - runnerPts).toFixed(2)),
          };
        });
        const vantagens = diffs.filter((d) => d.delta > 0);
        const desvantagens = diffs.filter((d) => d.delta < 0);

        return (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-6 shadow-2xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white">
                Comparativo Direto por Critério
              </h2>
              <span className="text-xs font-semibold tabular-nums text-slate-400">
                {docA.nota_objetiva.toFixed(2)} pts vs {docB.nota_objetiva.toFixed(2)} pts
              </span>
            </div>

            {docA.nota_objetiva === docB.nota_objetiva ? (
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
                <strong className="text-white">
                  Empate na nota objetiva ({docA.nota_objetiva.toFixed(2)} pts):
                </strong>{" "}
                desempate pelo maior tempo de UFRN —{" "}
                {`${formatTitleCase(leader.nome)} (#${leader.rank_geral}, ${leader.anos_ufrn.toFixed(2)} anos, admissão ${leader.admissao})`}{" "}
                fica à frente no ranking.
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3.5 text-xs text-slate-200 space-y-1.5">
                <p>
                  <strong className="text-white">
                    {formatTitleCase(leader.nome)} (#{leader.rank_geral})
                  </strong>{" "}
                  está{" "}
                  <strong className="text-emerald-300 tabular-nums">
                    +{totalDiff.toFixed(2)} pts
                  </strong>{" "}
                  à frente de{" "}
                  <strong className="text-white">
                    {formatTitleCase(runner.nome)} (#{runner.rank_geral})
                  </strong>{" "}
                  ({leader.nota_objetiva.toFixed(2)} vs{" "}
                  {runner.nota_objetiva.toFixed(2)} pts — não houve empate).
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {vantagens.map((v) => (
                    <span
                      key={v.criterio}
                      className="rounded-lg bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-300 ring-1 ring-emerald-500/30"
                    >
                      +{v.delta.toFixed(2)} pts em {v.criterio}
                    </span>
                  ))}
                  {desvantagens.map((d) => (
                    <span
                      key={d.criterio}
                      className="rounded-lg bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-amber-300 ring-1 ring-amber-500/30"
                    >
                      {d.delta.toFixed(2)} pts em {d.criterio}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="divide-y divide-white/[0.06]">
              {docA.score_breakdown.map((itemA, idx) => {
                const itemB = docB.score_breakdown[idx];
                const delta = Number((itemA.pontos - itemB.pontos).toFixed(2));
                const winA = delta > 0;
                const winB = delta < 0;
                return (
                  <div
                    key={itemA.criterio}
                    className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-3 sm:items-center"
                  >
                    <div
                      className={`rounded-xl p-3.5 ${
                        winA
                          ? "border border-emerald-500/40 bg-emerald-500/10"
                          : "border border-white/[0.06] bg-white/[0.02]"
                      }`}
                    >
                      <span className="block text-sm font-extrabold tabular-nums text-white">
                        {itemA.pontos.toFixed(2)} pts
                      </span>
                      <span className="block text-xs font-medium text-slate-300">
                        {itemA.valor}
                      </span>
                      <span className="mt-1 block text-[11px] leading-snug text-slate-400">
                        {itemA.descricao}
                      </span>
                    </div>

                    <div className="text-center space-y-1">
                      <span className="block text-xs font-bold text-slate-200">
                        {itemA.criterio}
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        Teto: {itemA.maximo} pts
                      </span>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                          winA
                            ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                            : winB
                              ? "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30"
                              : "bg-white/[0.05] text-slate-400"
                        }`}
                      >
                        {delta === 0
                          ? "Empate"
                          : winA
                            ? `+${delta.toFixed(2)} pts para A`
                            : `+${Math.abs(delta).toFixed(2)} pts para B`}
                      </span>
                    </div>

                    <div
                      className={`rounded-xl p-3.5 sm:text-right ${
                        winB
                          ? "border border-emerald-500/40 bg-emerald-500/10"
                          : "border border-white/[0.06] bg-white/[0.02]"
                      }`}
                    >
                      <span className="block text-sm font-extrabold tabular-nums text-white">
                        {itemB.pontos.toFixed(2)} pts
                      </span>
                      <span className="block text-xs font-medium text-slate-300">
                        {itemB.valor}
                      </span>
                      <span className="mt-1 block text-[11px] leading-snug text-slate-400">
                        {itemB.descricao}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default function CompararPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-400">
          Carregando comparador...
        </div>
      }
    >
      <CompararContent />
    </Suspense>
  );
}
