import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  GitCompareArrows,
  GraduationCap,
  Briefcase,
} from "lucide-react";
import { fetchDocente } from "@/lib/api";
import { formatTitleCase, getScoreTheme } from "@/lib/format";
import { DocenteAvaliacaoSection } from "@/components/DocenteAvaliacaoSection";
import { ScoreRing } from "@/components/ScoreRing";

export const dynamic = "force-dynamic";

export default async function DocentePage({
  params,
}: {
  params: Promise<{ siape: string }>;
}) {
  const { siape } = await params;

  let doc;
  try {
    doc = await fetchDocente(siape);
  } catch {
    notFound();
  }

  const theme = getScoreTheme(doc.nota_objetiva);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para o Ranking Geral
        </Link>
        <Link
          href={`/comparar?a=${doc.siape}`}
          className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#0d121d] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/[0.08] transition-colors"
        >
          <GitCompareArrows className="h-4 w-4 text-sky-400" />
          Comparar com outro docente
        </Link>
      </div>

      {/* Header Card */}
      <div className="rounded-3xl border border-white/[0.10] bg-gradient-to-b from-sky-500/[0.08] via-[#0d121d] to-[#0d121d] p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-amber-400/20 px-3 py-0.5 text-xs font-extrabold text-amber-300 ring-1 ring-amber-400/40 tabular-nums">
                  #{doc.rank_geral} no Ranking Geral
                </span>
                <span className="rounded-full bg-white/[0.08] px-3 py-0.5 text-xs font-semibold text-slate-200 tabular-nums">
                  #{doc.lotacao_stats.rank_lotacao} de{" "}
                  {doc.lotacao_stats.total_na_lotacao} na unidade
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {formatTitleCase(doc.nome)}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <Building2 className="h-4 w-4 text-sky-400" />
                  {formatTitleCase(doc.lotacao)}
                </span>
                <span className="tabular-nums">SIAPE: {doc.siape}</span>
              </p>
          </div>

          <div className="flex items-center gap-5 rounded-2xl border border-white/[0.10] bg-[#07090e]/80 p-5">
            <ScoreRing score={doc.nota_objetiva} size={74} />
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Nota Consolidada
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  className={`text-3xl font-extrabold tabular-nums ${theme.text}`}
                >
                  {(doc.nota_objetiva / 100).toFixed(2)}
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-500">
                  ({doc.nota_objetiva.toFixed(2)} / 1000)
                </span>
              </div>
              <span
                className={`mt-1.5 inline-block rounded-md px-2.5 py-0.5 text-[11px] font-bold ring-1 ${theme.bg} ${theme.text} ${theme.ring}`}
              >
                {theme.label}
              </span>
            </div>
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-6 sm:grid-cols-4">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <GraduationCap className="h-3.5 w-3.5 text-sky-400" />
              Titulação
            </span>
            <span className="mt-1 block text-sm font-bold text-white">
              {doc.formacao}
            </span>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Award className="h-3.5 w-3.5 text-emerald-400" />
              Classe Funcional
            </span>
            <span className="mt-1 block text-sm font-bold text-white">
              {doc.classe_funcional}
            </span>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Briefcase className="h-3.5 w-3.5 text-amber-400" />
              Regime / Vínculo
            </span>
            <span className="mt-1 block text-sm font-bold text-white">
              {doc.tipo_jornada_trabalho}
            </span>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-violet-400" />
              Admissão UFRN
            </span>
            <span className="mt-1 block text-sm font-bold tabular-nums text-white">
              {doc.admissao} ({doc.anos_ufrn.toFixed(1)} anos)
            </span>
          </div>
        </div>
      </div>

      {/* Score Breakdown */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              Decomposição Transparente da Nota
            </h2>
            <p className="text-xs text-slate-400">
              Média da unidade ({formatTitleCase(doc.lotacao)}):{" "}
              <strong className="text-emerald-400 tabular-nums">
                {(doc.lotacao_stats.media_lotacao / 100).toFixed(2)} (
                {doc.lotacao_stats.media_lotacao} pts)
              </strong>
            </p>
          </div>
          <Link
            href="/metodologia"
            className="text-xs font-semibold text-sky-400 hover:underline"
          >
            Ver pesos e fórmula →
          </Link>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {doc.score_breakdown.map((item) => {
            const pct = Math.min(100, (item.pontos / item.maximo) * 100);
            return (
              <div
                key={item.criterio}
                className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">
                    {item.criterio}
                  </span>
                  <span className="text-sm font-extrabold tabular-nums text-emerald-400">
                    {item.pontos.toFixed(2)}{" "}
                    <span className="text-xs font-medium text-slate-500">
                      / {item.maximo} pts
                    </span>
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  <strong className="text-slate-200">{item.valor}</strong> —{" "}
                  {item.descricao}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Community Evaluations */}
      <DocenteAvaliacaoSection
        siape={doc.siape}
        initialAvaliacoes={doc.avaliacoes}
        initialNotaComunidade={doc.nota_comunidade}
        initialTotalAvaliacoes={doc.total_avaliacoes}
        initialMedias={doc.medias_comunidade}
      />
    </div>
  );
}
