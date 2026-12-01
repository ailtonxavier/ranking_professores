import Link from "next/link";
import { ArrowLeft, CheckCircle2, BookOpen } from "lucide-react";

const CRITERIOS = [
  {
    titulo: "1. Titulação Acadêmica",
    teto: "250 pts (25%)",
    itens: [
      "Pós-Doutorado registrado: 250 pts",
      "Doutorado completo: 245 pts",
      "Mestrado completo: 175 pts",
      "Especialização lato sensu: 115 pts",
      "Graduação: 70 pts",
    ],
  },
  {
    titulo: "2. Carreira & Classe Funcional",
    teto: "250 pts (25%)",
    itens: [
      "Classe D — Professor Titular / Titular EBTT / Titular-Livre: 250 pts",
      "Classe C — Professor Associado / Classe C EBTT: 205 pts",
      "Classe B — Professor Adjunto / Classe B EBTT: 160 pts",
      "Classe A — Professor Assistente / Classe A EBTT: 115 pts",
      "Não Informada: 65 pts",
    ],
  },
  {
    titulo: "3. Regime de Dedicação",
    teto: "200 pts (20%)",
    itens: [
      "Dedicação Exclusiva (40h DE — ensino, pesquisa e extensão): 200 pts",
      "Jornada de 40 horas semanais: 140 pts",
      "Jornada de 20 horas semanais: 80 pts",
    ],
  },
  {
    titulo: "4. Trajetória & Progressão na UFRN",
    teto: "200 pts (20%)",
    itens: [
      "Senioridade institucional (até 135 pts): curva logarítmica contínua baseada nos anos de serviço na UFRN com teto em 45 anos",
      "Velocidade e eficiência de progressão funcional (até 65 pts): avalia o nível da carreira alcançado em relação ao tempo de casa",
    ],
  },
  {
    titulo: "5. Vínculo & Inserção Institucional",
    teto: "100 pts (10%)",
    itens: [
      "Vínculo efetivo permanente (75 pts), Colaborador/Cedido/Visitante (55–60 pts), Substituto/Temporário (40 pts)",
      "Fator de consolidação na unidade acadêmica (até 25 pts): pondera 65% da qualificação individual e 35% do porte da unidade de lotação (curva logarítmica até 120 docentes)",
    ],
  },
];

export default function MetodologiaPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Voltar ao ranking
      </Link>

      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">
          <BookOpen className="h-3.5 w-3.5" />
          Critérios &amp; Pesos Auditáveis
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          Metodologia de Pontuação
        </h1>
        <p className="text-sm leading-relaxed text-slate-400">
          Cada um dos 2.865 docentes da UFRN recebe uma pontuação de{" "}
          <strong className="text-white">0 a 1.000 pontos</strong> (exibida
          também na escala de <strong className="text-emerald-400">0,00 a 10,00</strong>)
          calculada a partir do arquivo oficial{" "}
          <code className="rounded bg-white/[0.08] px-1.5 py-0.5 text-xs text-sky-300">
            docentes.csv
          </code>{" "}
          do Portal de Dados Abertos da UFRN.
        </p>
      </div>

      <div className="space-y-4">
        {CRITERIOS.map((c) => (
          <div
            key={c.titulo}
            className="rounded-2xl border border-white/[0.08] bg-[#0d121d] p-6 shadow-xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                {c.titulo}
              </h2>
              <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-extrabold tabular-nums text-emerald-300 ring-1 ring-emerald-500/30">
                Máx: {c.teto}
              </span>
            </div>
            <ul className="mt-3.5 space-y-2 text-xs text-slate-300">
              {c.itens.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-sky-500/25 bg-[#0d121d] p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-sky-400" />
            Critérios de Desempate do Ranking
          </h2>
          <span className="rounded-full bg-sky-500/15 px-3 py-0.5 text-xs font-extrabold text-sky-300 ring-1 ring-sky-500/30">
            Ordem determinística
          </span>
        </div>
        <ul className="mt-3.5 space-y-2 text-xs text-slate-300">
          <li className="flex items-start gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
            <span>
              <strong className="text-white">1º — Tempo de UFRN:</strong> em caso de empate na nota objetiva, vence o docente com maior tempo de serviço na instituição (mais anos de UFRN e, persistindo o empate no arredondamento, data de admissão mais antiga).
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
            <span>
              <strong className="text-white">2º — Ordem Alfabética:</strong> se a pontuação e a data de admissão forem idênticas, o desempate ocorre por ordem alfabética do nome (e matrícula SIAPE).
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
            <span>
              <strong className="text-white">Ranking de Unidades Acadêmicas:</strong> em caso de empate na média de pontuação da unidade, o desempate prioriza o maior tempo médio de UFRN do quadro docente, seguido pelo total de docentes.
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
