"use client";

import { useMemo, useState } from "react";
import { Building2, Search, Trophy, GraduationCap, Clock } from "lucide-react";
import type { UnidadeItem } from "@/types/docente";
import { formatTitleCase, getScoreTheme } from "@/lib/format";

export function UnidadesClient({ initialItems }: { initialItems: UnidadeItem[] }) {
  const [q, setQ] = useState("");
  const [minDocentes, setMinDocentes] = useState(1);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return initialItems.filter((u) => {
      if (u.total_docentes < minDocentes) return false;
      if (term && !u.lotacao.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [initialItems, q, minDocentes]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">
            <Building2 className="h-3.5 w-3.5" />
            {initialItems.length} Departamentos, Escolas e Institutos
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Ranking das Unidades Acadêmicas
          </h1>
          <p className="text-sm text-slate-400">
            Comparativo entre todas as unidades de lotação da UFRN por média de
            pontuação objetiva, percentual de doutores e dedicação exclusiva.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar departamento ou escola..."
              className="w-full sm:w-72 rounded-xl border border-white/[0.12] bg-[#0d121d] py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <select
            value={minDocentes}
            onChange={(e) => setMinDocentes(Number(e.target.value))}
            className="rounded-xl border border-white/[0.12] bg-[#0d121d] px-3.5 py-2.5 text-xs font-semibold text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value={1}>Todas as unidades ({initialItems.length})</option>
            <option value={5}>5+ docentes</option>
            <option value={15}>15+ docentes</option>
            <option value={30}>Grandes unidades (30+)</option>
          </select>
        </div>
      </div>

      {/* Top 3 Unidades */}
      {filtered.length >= 3 && !q && (
        <div className="grid gap-4 md:grid-cols-3">
          {filtered.slice(0, 3).map((u, idx) => {
            const theme = getScoreTheme(u.media_nota);
            const borderStyle =
              idx === 0
                ? "border-amber-400/40 bg-gradient-to-b from-amber-500/[0.10] to-[#0d121d]"
                : idx === 1
                  ? "border-sky-400/35 bg-gradient-to-b from-sky-500/[0.08] to-[#0d121d]"
                  : "border-emerald-400/35 bg-gradient-to-b from-emerald-500/[0.08] to-[#0d121d]";
            return (
              <div
                key={u.lotacao}
                className={`rounded-2xl border p-5 ${borderStyle}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1 text-xs font-bold text-amber-300">
                    <Trophy className="h-3.5 w-3.5" />#{idx + 1} Unidade
                  </span>
                  <span
                    className={`rounded-lg px-2.5 py-1 text-sm font-extrabold tabular-nums ring-1 ${theme.bg} ${theme.text} ${theme.ring}`}
                  >
                    {(u.media_nota / 100).toFixed(2)} ({u.media_nota.toFixed(1)})
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-white">
                  {formatTitleCase(u.lotacao)}
                </h3>
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-3 text-xs text-slate-400 tabular-nums">
                  <span>
                    <strong className="text-white">{u.total_docentes}</strong>{" "}
                    docentes
                  </span>
                  <span>·</span>
                  <span className="text-emerald-400">
                    {u.pct_doutores}% doutores
                  </span>
                  <span>·</span>
                  <span className="text-sky-400">{u.pct_de}% DE</span>
                  {u.media_anos !== undefined && (
                    <>
                      <span>·</span>
                      <span>{u.media_anos.toFixed(1)}a UFRN</span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] shadow-2xl overflow-hidden">
        <div className="border-b border-white/[0.08] bg-white/[0.02] px-5 py-3.5 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-300">
            Exibindo {filtered.length} de {initialItems.length} unidades
          </span>
        </div>

        <div className="hidden md:grid md:grid-cols-12 gap-4 border-b border-white/[0.08] bg-white/[0.03] px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <div className="col-span-1">Pos.</div>
          <div className="col-span-5">Unidade Acadêmica</div>
          <div className="col-span-2 text-right">Quadro</div>
          <div className="col-span-2 text-right">Doutores &amp; DE</div>
          <div className="col-span-2 text-right">Média da Unidade</div>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {filtered.map((u, idx) => {
            const theme = getScoreTheme(u.media_nota);
            return (
              <div
                key={u.lotacao}
                className="grid grid-cols-1 gap-2.5 px-5 py-4 transition-colors hover:bg-white/[0.03] md:grid-cols-12 md:items-center"
              >
                <div className="md:col-span-1 flex items-center justify-between">
                  <span
                    className={`inline-flex min-w-[2.5rem] items-center justify-center rounded-lg px-2 py-1 text-xs font-extrabold tabular-nums ${
                      idx === 0
                        ? "bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40"
                        : idx === 1
                          ? "bg-sky-400/20 text-sky-300 ring-1 ring-sky-400/40"
                          : idx === 2
                            ? "bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/40"
                            : "bg-white/[0.05] text-slate-400"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <span
                    className={`md:hidden rounded-lg px-2.5 py-1 text-xs font-extrabold tabular-nums ring-1 ${theme.bg} ${theme.text} ${theme.ring}`}
                  >
                    {(u.media_nota / 100).toFixed(2)} ({u.media_nota.toFixed(1)})
                  </span>
                </div>

                <div className="md:col-span-5">
                  <p className="text-sm font-bold text-white">
                    {formatTitleCase(u.lotacao)}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Maior nota: {u.maior_nota.toFixed(1)} pts
                    {u.media_anos !== undefined
                      ? ` · Tempo médio UFRN: ${u.media_anos.toFixed(1)} anos`
                      : ""}
                    {u.total_titulares !== undefined
                      ? ` · ${u.total_titulares} titulares`
                      : ""}
                  </p>
                </div>

                <div className="md:col-span-2 md:text-right text-xs font-semibold tabular-nums text-slate-300">
                  {u.total_docentes}{" "}
                  {u.total_docentes === 1 ? "docente" : "docentes"}
                </div>

                <div className="md:col-span-2 flex md:flex-col md:items-end gap-3 md:gap-0.5 text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {u.pct_doutores}% doutores
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-400 font-medium">
                    <Clock className="h-3.5 w-3.5" />
                    {u.pct_de}% DE
                  </span>
                </div>

                <div className="hidden md:col-span-2 md:flex md:flex-col md:items-end">
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`rounded-lg px-2.5 py-1 text-xs font-extrabold tabular-nums ring-1 ${theme.bg} ${theme.text} ${theme.ring}`}
                    >
                      {(u.media_nota / 100).toFixed(2)}
                    </span>
                    <span className="text-xs font-bold tabular-nums text-slate-400">
                      {u.media_nota.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
