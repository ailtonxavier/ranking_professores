"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  Trophy,
  Star,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  X,
  ArrowUpRight,
  RotateCcw,
  Users,
  Building2,
  GraduationCap,
  Clock,
  Award,
  TrendingUp,
} from "lucide-react";
import type {
  Docente,
  DocentesResponse,
  FiltersResponse,
  StatsResponse,
} from "@/types/docente";
import { fetchDocentes } from "@/lib/api";
import {
  formatTitleCase,
  getScoreTheme,
  shortClasse,
  shortJornada,
} from "@/lib/format";
import { ScoreRing } from "@/components/ScoreRing";

interface RankingDashboardProps {
  initialStats: StatsResponse;
  initialFilters: FiltersResponse;
  initialRanking: DocentesResponse;
  topThree: Docente[];
}

export function RankingDashboard({
  initialStats,
  initialFilters,
  initialRanking,
  topThree,
}: RankingDashboardProps) {
  const [data, setData] = useState<DocentesResponse>(initialRanking);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [lotacao, setLotacao] = useState("");
  const [formacao, setFormacao] = useState("");
  const [jornada, setJornada] = useState("");
  const [classe, setClasse] = useState("");
  const [vinculo, setVinculo] = useState("");
  const [sortBy, setSortBy] = useState("nota_objetiva");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const [compareList, setCompareList] = useState<Docente[]>([]);
  const isFirstRender = useRef(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 240);
    return () => clearTimeout(timer);
  }, [q]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchDocentes({
        q: debouncedQ,
        lotacao,
        formacao,
        jornada,
        classe,
        vinculo,
        sort_by: sortBy,
        order,
        page,
        limit,
      });
      setData(res);
    } catch (err) {
      console.error(err);
      setErrorMsg("Não foi possível atualizar a lista no momento.");
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, lotacao, formacao, jornada, classe, vinculo, sortBy, order, page, limit]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    loadData();
  }, [loadData]);

  const hasActiveFilters = Boolean(
    debouncedQ || lotacao || formacao || jornada || classe || vinculo
  );

  const resetFilters = () => {
    setQ("");
    setDebouncedQ("");
    setLotacao("");
    setFormacao("");
    setJornada("");
    setClasse("");
    setVinculo("");
    setSortBy("nota_objetiva");
    setOrder("desc");
    setPage(1);
  };

  const toggleCompare = (doc: Docente) => {
    setCompareList((prev) => {
      const exists = prev.some((item) => item.siape === doc.siape);
      if (exists) return prev.filter((item) => item.siape !== doc.siape);
      if (prev.length >= 2) return [prev[1], doc];
      return [...prev, doc];
    });
  };

  const podiumConfigs = [
    {
      card: "border-amber-400/40 bg-gradient-to-b from-amber-500/[0.12] via-[#0d121d] to-[#0d121d] shadow-lg shadow-amber-500/5",
      badge: "bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40",
      avatar: "bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950",
      label: "1º Lugar · Ouro",
    },
    {
      card: "border-sky-400/35 bg-gradient-to-b from-sky-500/[0.10] via-[#0d121d] to-[#0d121d] shadow-lg shadow-sky-500/5",
      badge: "bg-sky-400/20 text-sky-300 ring-1 ring-sky-400/40",
      avatar: "bg-gradient-to-br from-sky-400 to-blue-600 text-white",
      label: "2º Lugar · Prata",
    },
    {
      card: "border-emerald-400/35 bg-gradient-to-b from-emerald-500/[0.10] via-[#0d121d] to-[#0d121d] shadow-lg shadow-emerald-500/5",
      badge: "bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/40",
      avatar: "bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950",
      label: "3º Lugar · Bronze",
    },
  ];

  const startIdx = data.total === 0 ? 0 : (data.page - 1) * data.limit + 1;
  const endIdx = Math.min(data.total, data.page * data.limit);

  // Números de página visíveis
  const visiblePages: number[] = [];
  const totalPages = data.pages;
  const current = data.page;
  for (let p = Math.max(1, current - 2); p <= Math.min(totalPages, current + 2); p++) {
    visiblePages.push(p);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header + Search */}
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            Universidade Federal do Rio Grande do Norte
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Ranking dos Docentes da UFRN
          </h1>
          <p className="text-sm leading-relaxed text-slate-400 sm:text-base">
            Classificação auditável de todos os{" "}
            <strong className="text-slate-200">
              {initialStats.total_docentes.toLocaleString("pt-BR")} professores
            </strong>{" "}
            com base em titulação, progressão funcional, regime de dedicação,
            trajetória institucional e avaliação discente.
          </p>
        </div>

        {/* Spotlight Search */}
        <div className="w-full lg:max-w-md">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-4 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome, matrícula SIAPE ou departamento..."
              className="w-full rounded-2xl border border-white/[0.12] bg-[#0d121d] py-3.5 pl-11 pr-20 text-sm text-white shadow-xl placeholder:text-slate-500 transition-all focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-500/15"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute right-3 rounded-lg bg-white/[0.08] px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-white/[0.15] hover:text-white"
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Painel de Métricas do Quadro Docente */}
      <section className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Total Docentes</span>
              <Users className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">
              {initialStats.total_docentes.toLocaleString("pt-BR")}
            </p>
            <span className="mt-0.5 block text-[11px] text-slate-500">
              100% do CSV oficial
            </span>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Média UFRN</span>
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <p className="text-2xl font-extrabold tabular-nums text-emerald-400">
                {(initialStats.media_geral / 100).toFixed(2)}
              </p>
              <span className="text-xs font-semibold tabular-nums text-slate-500">
                ({initialStats.media_geral} pts)
              </span>
            </div>
            <span className="mt-0.5 block text-[11px] text-slate-500 tabular-nums">
              Máx {initialStats.maior_nota} · Mín {initialStats.menor_nota}
            </span>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Doutores</span>
              <GraduationCap className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">
              {initialStats.pct_doutores}%
            </p>
            <span className="mt-0.5 block text-[11px] text-slate-500 tabular-nums">
              {initialStats.total_doutores?.toLocaleString("pt-BR")} doutores
            </span>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Dedicação Excl.</span>
              <Clock className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">
              {initialStats.pct_dedicacao_exclusiva}%
            </p>
            <span className="mt-0.5 block text-[11px] text-slate-500 tabular-nums">
              {initialStats.total_de?.toLocaleString("pt-BR")} em regime DE
            </span>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Titulares</span>
              <Award className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">
              {initialStats.pct_titulares ?? 22.4}%
            </p>
            <span className="mt-0.5 block text-[11px] text-slate-500 tabular-nums">
              {initialStats.total_titulares?.toLocaleString("pt-BR")} no topo da carreira
            </span>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>Unidades</span>
              <Building2 className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">
              {initialStats.total_unidades}
            </p>
            <span className="mt-0.5 block text-[11px] text-slate-500 tabular-nums">
              Tempo médio: {initialStats.media_anos_ufrn ?? 14.5} anos
            </span>
          </div>
        </div>

        {/* Barra de Distribuição de Faixas de Nota */}
        {initialStats.distribuicao_faixas && (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-300">
                Distribuição do Quadro Docente por Faixa de Pontuação
              </span>
              <div className="flex flex-wrap items-center gap-4">
                {initialStats.distribuicao_faixas.map((f) => {
                  const pct = (
                    (f.total / Math.max(1, initialStats.total_docentes)) *
                    100
                  ).toFixed(1);
                  const dotColor =
                    f.cor === "emerald"
                      ? "bg-emerald-400"
                      : f.cor === "sky"
                        ? "bg-sky-400"
                        : f.cor === "amber"
                          ? "bg-amber-400"
                          : "bg-rose-500";
                  return (
                    <span
                      key={f.faixa}
                      className="inline-flex items-center gap-1.5 text-slate-400 tabular-nums"
                    >
                      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                      <strong className="text-slate-200">{f.faixa}:</strong>{" "}
                      {f.total.toLocaleString("pt-BR")} ({pct}%)
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-white/[0.05]">
              {initialStats.distribuicao_faixas.map((f) => {
                const pct =
                  (f.total / Math.max(1, initialStats.total_docentes)) * 100;
                const barColor =
                  f.cor === "emerald"
                    ? "bg-emerald-500"
                    : f.cor === "sky"
                      ? "bg-sky-500"
                      : f.cor === "amber"
                        ? "bg-amber-500"
                        : "bg-rose-500";
                return (
                  <div
                    key={f.faixa}
                    className={`${barColor} h-full transition-all`}
                    style={{ width: `${pct}%` }}
                    title={`${f.faixa}: ${f.total} docentes`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Pódio Top 3 */}
      {!hasActiveFilters && page === 1 && topThree.length >= 3 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                Pódio Geral UFRN
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={`/comparar?a=${topThree[0].siape}&b=${topThree[1].siape}`}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                Comparar 1º × 2º →
              </Link>
              <span className="text-slate-700">·</span>
              <Link
                href="/metodologia"
                className="text-xs font-semibold text-sky-400 hover:text-sky-300 transition-colors"
              >
                Como a nota é calculada →
              </Link>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {topThree.slice(0, 3).map((doc, idx) => {
              const cfg = podiumConfigs[idx];
              return (
                <Link
                  key={doc.siape}
                  href={`/docentes/${doc.siape}`}
                  className={`group relative flex flex-col justify-between rounded-2xl border p-5 transition-all hover:-translate-y-1 ${cfg.card}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${cfg.badge}`}
                      >
                        <Trophy className="h-3.5 w-3.5" />
                        {cfg.label}
                      </span>
                      <ScoreRing score={doc.nota_objetiva} size={62} />
                    </div>

                    <div className="mt-4 min-w-0">
                      <h3 className="truncate text-base font-bold text-white group-hover:text-sky-400 transition-colors">
                        {formatTitleCase(doc.nome)}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-slate-400">
                        {formatTitleCase(doc.lotacao)}
                      </p>
                    </div>

                    {/* Mini decomposição nos 5 eixos */}
                    <div className="mt-4 grid grid-cols-5 gap-1.5 rounded-xl bg-white/[0.03] p-2.5 text-center border border-white/[0.05]">
                      <div>
                        <span className="block text-[10px] text-slate-500">Titul.</span>
                        <span className="text-xs font-bold tabular-nums text-slate-200">
                          {Math.round(doc.pts_titulacao)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">Classe</span>
                        <span className="text-xs font-bold tabular-nums text-slate-200">
                          {Math.round(doc.pts_classe)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">Regime</span>
                        <span className="text-xs font-bold tabular-nums text-slate-200">
                          {Math.round(doc.pts_regime)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">Trajet.</span>
                        <span className="text-[11px] font-bold tabular-nums text-emerald-400">
                          {doc.pts_experiencia.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">Vínc.</span>
                        <span className="text-[11px] font-bold tabular-nums text-sky-400">
                          {doc.pts_vinculo.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3 text-[11px] font-medium text-slate-400">
                    <span>
                      {doc.formacao} · {shortClasse(doc.classe_funcional)}
                    </span>
                    <span className="tabular-nums text-slate-300">
                      {doc.anos_ufrn.toFixed(1)} anos UFRN
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Tabela Completa de Classificação */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#0d121d] shadow-2xl overflow-hidden">
        {/* Barra de Controles e Filtros */}
        <div className="border-b border-white/[0.08] bg-white/[0.02] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-bold text-white">
                Quadro Geral de Docentes
              </h2>
              <p className="text-xs text-slate-400 tabular-nums">
                Mostrando{" "}
                <strong className="text-white">
                  {startIdx}–{endIdx}
                </strong>{" "}
                de{" "}
                <strong className="text-emerald-400">
                  {data.total.toLocaleString("pt-BR")}
                </strong>{" "}
                professores
                {hasActiveFilters ? " (filtrado)" : ""}
                {" · Desempate: maior tempo de UFRN"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Itens por página"
                className="rounded-xl border border-white/[0.12] bg-[#131a29] px-3 py-2 text-xs font-semibold text-slate-200 focus:border-sky-400 focus:outline-none"
              >
                <option value={50}>Exibir: 50 por página</option>
                <option value={100}>Exibir: 100 por página</option>
                <option value={250}>Exibir: 250 por página</option>
                <option value={3000}>Exibir: Todos (2.865)</option>
              </select>

              <select
                value={`${sortBy}:${order}`}
                onChange={(e) => {
                  const [sb, ord] = e.target.value.split(":");
                  setSortBy(sb);
                  setOrder(ord);
                  setPage(1);
                }}
                aria-label="Ordenar por"
                className="rounded-xl border border-white/[0.12] bg-[#131a29] px-3 py-2 text-xs font-semibold text-slate-200 focus:border-sky-400 focus:outline-none"
              >
                <option value="nota_objetiva:desc">Ordenar: Maior Nota</option>
                <option value="nota_objetiva:asc">Ordenar: Menor Nota</option>
                <option value="anos_ufrn:desc">Ordenar: Maior Tempo UFRN</option>
                <option value="anos_ufrn:asc">Ordenar: Mais Recentes</option>
                <option value="nota_comunidade:desc">
                  Ordenar: Avaliação Discente
                </option>
                <option value="nome:asc">Ordenar: Nome (A–Z)</option>
              </select>

              <button
                type="button"
                onClick={() => setShowMoreFilters(!showMoreFilters)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                  showMoreFilters
                    ? "border-sky-400 bg-sky-500/20 text-sky-300"
                    : "border-white/[0.12] bg-[#131a29] text-slate-300 hover:bg-white/[0.08]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Mais filtros
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Limpar filtros
                </button>
              )}
            </div>
          </div>

          {/* Filtros Principais Sempre Visíveis */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={lotacao}
              onChange={(e) => {
                setLotacao(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por unidade"
              className="lg:col-span-2 w-full rounded-xl border border-white/[0.10] bg-[#131a29] px-3.5 py-2.5 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="">Todas as Unidades / Departamentos (131)</option>
              {initialFilters.lotacoes.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {formatTitleCase(opt.value)} ({opt.count})
                </option>
              ))}
            </select>

            <select
              value={formacao}
              onChange={(e) => {
                setFormacao(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por titulação"
              className="w-full rounded-xl border border-white/[0.10] bg-[#131a29] px-3.5 py-2.5 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="">Todas as Titulações</option>
              {initialFilters.formacoes.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value} ({opt.count})
                </option>
              ))}
            </select>

            <select
              value={jornada}
              onChange={(e) => {
                setJornada(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por regime"
              className="w-full rounded-xl border border-white/[0.10] bg-[#131a29] px-3.5 py-2.5 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="">Todos os Regimes</option>
              {initialFilters.jornadas.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.value} ({opt.count})
                </option>
              ))}
            </select>
          </div>

          {showMoreFilters && (
            <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
              <select
                value={classe}
                onChange={(e) => {
                  setClasse(e.target.value);
                  setPage(1);
                }}
                aria-label="Classe funcional"
                className="w-full rounded-xl border border-white/[0.10] bg-[#131a29] px-3.5 py-2.5 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
              >
                <option value="">Todas as Classes Funcionais</option>
                {initialFilters.classes.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value} ({opt.count})
                  </option>
                ))}
              </select>

              <select
                value={vinculo}
                onChange={(e) => {
                  setVinculo(e.target.value);
                  setPage(1);
                }}
                aria-label="Vínculo"
                className="w-full rounded-xl border border-white/[0.10] bg-[#131a29] px-3.5 py-2.5 text-xs font-medium text-slate-200 focus:border-sky-400 focus:outline-none"
              >
                <option value="">Todos os Vínculos</option>
                {initialFilters.vinculos.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value} ({opt.count})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="border-b border-rose-500/30 bg-rose-500/10 px-5 py-3 text-xs font-semibold text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Table Header */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-4 border-b border-white/[0.08] bg-white/[0.03] px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <div className="col-span-1">Pos.</div>
          <div className="col-span-4">Docente &amp; Unidade</div>
          <div className="col-span-3">Carreira &amp; Regime</div>
          <div className="col-span-2 text-right">Nota / Pontuação</div>
          <div className="col-span-2 text-right">Ações</div>
        </div>

        {/* Rows */}
        <div
          className={`divide-y divide-white/[0.06] transition-opacity ${
            loading ? "opacity-50" : ""
          }`}
        >
          {data.items.length === 0 ? (
            <div className="p-14 text-center">
              <p className="text-sm font-semibold text-slate-300">
                Nenhum docente encontrado com esses critérios.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
              >
                Limpar todos os filtros
              </button>
            </div>
          ) : (
            data.items.map((doc) => {
              const theme = getScoreTheme(doc.nota_objetiva);
              const isSelected = compareList.some((c) => c.siape === doc.siape);
              return (
                <div
                  key={doc.siape}
                  className="group grid grid-cols-1 gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.03] sm:px-5 lg:grid-cols-12 lg:items-center lg:gap-4"
                >
                  {/* Rank */}
                  <div className="flex items-center justify-between lg:col-span-1 lg:justify-start">
                    <span
                      className={`inline-flex min-w-[2.75rem] items-center justify-center rounded-lg px-2 py-1 text-xs font-extrabold tabular-nums ${
                        doc.rank_geral === 1
                          ? "bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40"
                          : doc.rank_geral === 2
                            ? "bg-sky-400/20 text-sky-300 ring-1 ring-sky-400/40"
                            : doc.rank_geral === 3
                              ? "bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/40"
                              : doc.rank_geral <= 10
                                ? "bg-white/[0.10] text-white"
                                : "bg-white/[0.04] text-slate-400"
                      }`}
                    >
                      #{doc.rank_geral}
                    </span>

                    <span
                      className={`lg:hidden rounded-lg px-2.5 py-1 text-xs font-extrabold tabular-nums ring-1 ${theme.bg} ${theme.text} ${theme.ring}`}
                    >
                      {(doc.nota_objetiva / 100).toFixed(2)} ({doc.nota_objetiva.toFixed(2)})
                    </span>
                  </div>

                  {/* Docente */}
                  <div className="lg:col-span-4 min-w-0">
                    <Link
                      href={`/docentes/${doc.siape}`}
                      className="block truncate text-sm font-bold text-white hover:text-sky-400 transition-colors"
                    >
                      {formatTitleCase(doc.nome)}
                    </Link>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                      <button
                        type="button"
                        onClick={() => {
                          setLotacao(doc.lotacao);
                          setPage(1);
                        }}
                        className="truncate hover:text-sky-300 hover:underline text-left"
                        title="Filtrar por esta unidade"
                      >
                        {formatTitleCase(doc.lotacao)}
                      </button>
                      <span className="shrink-0 text-slate-600">·</span>
                      <span className="shrink-0 tabular-nums text-slate-500">
                        {doc.siape}
                      </span>
                    </div>
                  </div>

                  {/* Qualificação */}
                  <div className="lg:col-span-3 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-white/[0.06] px-2 py-0.5 text-[11px] font-semibold text-slate-200">
                      {doc.formacao}
                    </span>
                    <span className="rounded-lg bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                      {shortClasse(doc.classe_funcional)}
                    </span>
                    <span className="rounded-lg bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-slate-400 tabular-nums">
                      {shortJornada(doc.tipo_jornada_trabalho)} · {doc.anos_ufrn.toFixed(1)}a
                    </span>
                    {doc.total_avaliacoes > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {doc.nota_comunidade.toFixed(1)}
                      </span>
                    )}
                  </div>

                  {/* Score */}
                  <div className="hidden lg:col-span-2 lg:flex lg:items-center lg:justify-end lg:gap-3">
                    <div className="text-right">
                      <div className="flex items-baseline justify-end gap-1.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-extrabold tabular-nums ring-1 ${theme.bg} ${theme.text} ${theme.ring}`}
                        >
                          {(doc.nota_objetiva / 100).toFixed(2)}
                        </span>
                        <span className="text-xs font-bold tabular-nums text-slate-300">
                          {doc.nota_objetiva.toFixed(2)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className={`h-full rounded-full ${theme.bar}`}
                          style={{
                            width: `${Math.min(100, (doc.nota_objetiva / 1000) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="lg:col-span-2 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCompare(doc)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                        isSelected
                          ? "border-sky-400 bg-sky-500/20 text-sky-300"
                          : "border-white/[0.10] bg-white/[0.03] text-slate-300 hover:bg-white/[0.08] hover:text-white"
                      }`}
                    >
                      <GitCompareArrows className="h-3.5 w-3.5" />
                      {isSelected ? "Selecionado" : "Comparar"}
                    </button>
                    <Link
                      href={`/docentes/${doc.siape}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/[0.12] hover:bg-sky-500 hover:text-slate-950 hover:ring-sky-400 transition-all"
                    >
                      Perfil
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Paginação Completa */}
        {data.pages > 1 && (
          <div className="flex flex-col items-center justify-between gap-4 border-t border-white/[0.08] bg-white/[0.02] px-5 py-4 sm:flex-row">
            <p className="text-xs text-slate-400 tabular-nums">
              Página <strong className="text-white">{data.page}</strong> de{" "}
              <strong className="text-white">{data.pages}</strong> · Total de{" "}
              <strong className="text-emerald-400">
                {data.total.toLocaleString("pt-BR")}
              </strong>{" "}
              docentes
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-white/[0.10] bg-[#131a29] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/[0.08] disabled:opacity-35"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Anterior
              </button>

              {visiblePages[0] > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setPage(1)}
                    className="rounded-xl border border-white/[0.10] bg-[#131a29] px-3 py-1.5 text-xs font-semibold tabular-nums text-slate-300 hover:bg-white/[0.08]"
                  >
                    1
                  </button>
                  {visiblePages[0] > 2 && (
                    <span className="px-1 text-xs text-slate-500">…</span>
                  )}
                </>
              )}

              {visiblePages.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold tabular-nums transition-all ${
                    p === data.page
                      ? "bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20"
                      : "border border-white/[0.10] bg-[#131a29] text-slate-300 hover:bg-white/[0.08]"
                  }`}
                >
                  {p}
                </button>
              ))}

              {visiblePages[visiblePages.length - 1] < totalPages && (
                <>
                  {visiblePages[visiblePages.length - 1] < totalPages - 1 && (
                    <span className="px-1 text-xs text-slate-500">…</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setPage(totalPages)}
                    className="rounded-xl border border-white/[0.10] bg-[#131a29] px-3 py-1.5 text-xs font-semibold tabular-nums text-slate-300 hover:bg-white/[0.08]"
                  >
                    {totalPages}
                  </button>
                </>
              )}

              <button
                type="button"
                disabled={page >= data.pages}
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-white/[0.10] bg-[#131a29] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/[0.08] disabled:opacity-35"
              >
                Próxima
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Compare Floating Pill */}
      {compareList.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-50 w-[92%] max-w-lg -translate-x-1/2 rounded-2xl border border-sky-500/40 bg-[#0b101b]/95 p-3.5 text-white shadow-2xl backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {compareList.map((doc) => (
                <span
                  key={doc.siape}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/[0.10] px-2.5 py-1 text-xs font-semibold"
                >
                  {formatTitleCase(doc.nome).split(" ").slice(0, 2).join(" ")}
                  <button
                    type="button"
                    onClick={() => toggleCompare(doc)}
                    aria-label="Remover"
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
            {compareList.length === 2 ? (
              <Link
                href={`/comparar?a=${compareList[0].siape}&b=${compareList[1].siape}`}
                className="rounded-xl bg-sky-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-300 transition-colors"
              >
                Comparar agora →
              </Link>
            ) : (
              <span className="text-xs text-slate-400">
                Selecione mais 1 docente
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
