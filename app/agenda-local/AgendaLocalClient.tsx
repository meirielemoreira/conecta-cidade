'use client';

import Image from 'next/image';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../lib/supabase';

type Profissional = {
  id: string;
  nome_completo: string;
  profissao: string;
  whatsapp: string;
  instagram?: string | null;
  descricao?: string | null;
  foto_url?: string | null;
  cidade?: string | null;
  indicado_rede?: boolean | null;
};

type Cidade = {
  id: string;
  nome: string;
  slug: string;
  estado: string;
};

function normalizarTexto(texto?: string | null) {
  if (!texto) return '';

  return texto
    .trim()
    .toLocaleLowerCase('pt-BR')
    .replace(
      /(^|[\s\-–—/])([a-záàâãéèêíïóôõöúç])/g,
      (match) => match.toLocaleUpperCase('pt-BR')
    );
}

function corPontoCategoria(profissao?: string | null) {
  const cores = [
    'bg-[#0E7490]',
    'bg-orange-500',
    'bg-cyan-500',
    'bg-amber-500',
    'bg-teal-500',
    'bg-sky-500',
    'bg-rose-500',
    'bg-indigo-500',
  ];

  if (!profissao) return cores[0];

  const texto = profissao.trim().toLowerCase();
  let soma = 0;

  for (let i = 0; i < texto.length; i++) {
    soma += texto.charCodeAt(i);
  }

  return cores[soma % cores.length];
}

export default function AgendaLocalPage() {
  return (
    <Suspense fallback={<CarregandoAgendaLocal />}>
      <AgendaLocalConteudo />
    </Suspense>
  );
}

function AgendaLocalConteudo() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const cidadeUrl = searchParams.get('cidade') || '';

  const [profissionais, setProfissionais] =
    useState<Profissional[]>([]);

  const [cidades, setCidades] =
    useState<Cidade[]>([]);

  const [cidadeSelecionada, setCidadeSelecionada] =
    useState(cidadeUrl);

  const [busca, setBusca] = useState('');

  const [loading, setLoading] = useState(true);

  /*
   * =====================================================
   * SINCRONIZAR CIDADE DA URL
   * =====================================================
   */

  useEffect(() => {
    setCidadeSelecionada(cidadeUrl);
  }, [cidadeUrl]);

  /*
   * =====================================================
   * CARREGAR CIDADES
   * =====================================================
   */

  useEffect(() => {
    carregarCidades();
  }, []);

  /*
   * =====================================================
   * CARREGAR CONTEÚDO DA CIDADE
   * =====================================================
   */

  useEffect(() => {
    carregarProfissionais();
  }, [cidadeSelecionada]);

  async function carregarCidades() {
    const { data, error } = await supabase
      .from('cidades')
      .select('id, nome, slug, estado')
      .eq('ativa', true)
      .order('nome', { ascending: true });

    if (error) {
      console.error('Erro ao carregar cidades:', error);
      setCidades([]);
      return;
    }

    setCidades((data || []) as Cidade[]);
  }

  /*
   * =====================================================
   * PROFISSIONAIS / EMPRESAS
   * =====================================================
   */

  async function carregarProfissionais() {
    setLoading(true);

    let query = supabase
      .from('agenda_local')
      .select('*')
      .eq('ativo', true)
      .eq('aprovado', true);

    if (cidadeSelecionada) {
      query = query.eq('cidade', cidadeSelecionada);
    }

    const { data, error } = await query.order(
      'data_cadastro',
      { ascending: false }
    );

    if (error) {
      console.error('Erro ao carregar profissionais:', error);
      setProfissionais([]);
    } else {
      setProfissionais((data || []) as Profissional[]);
    }

    setLoading(false);
  }

  /*
   * =====================================================
   * ALTERAR CIDADE
   * =====================================================
   */

  function alterarCidade(novaCidade: string) {
    setCidadeSelecionada(novaCidade);

    const parametros = new URLSearchParams(
      searchParams.toString()
    );

    if (novaCidade) {
      parametros.set('cidade', novaCidade);
    } else {
      parametros.delete('cidade');
    }

    const queryString = parametros.toString();

    router.replace(
      queryString ? `?${queryString}` : '?',
      { scroll: false }
    );
  }

  /*
   * =====================================================
   * BUSCA
   * =====================================================
   */

  const profissionaisFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    if (!termo) {
      return profissionais;
    }

    return profissionais.filter(
      (item) =>
        item.nome_completo?.toLowerCase().includes(termo) ||
        item.profissao?.toLowerCase().includes(termo) ||
        item.descricao?.toLowerCase().includes(termo) ||
        item.cidade?.toLowerCase().includes(termo)
    );
  }, [profissionais, busca]);

  const linkCadastro = cidadeSelecionada
    ? `/agenda-local/cadastro?cidade=${encodeURIComponent(
        cidadeSelecionada
      )}`
    : '/agenda-local/cadastro';

  const linkRedeConecta =
    'https://wa.me/5531984949887?text=' +
    encodeURIComponent(
      'Olá! Gostaria de saber mais sobre a Rede Conecta – Empresários Indicados.'
    );

  /*
   * =====================================================
   * PÁGINA
   * =====================================================
   */

  return (
    <main className="bg-slate-50 min-h-screen">

      {/* CABEÇALHO MODERNO (AZUL PETRÓLEO #0F4C5C / #0E7490 + LARANJA #F97316) */}

      <section className="relative overflow-hidden bg-gradient-to-r from-[#0F4C5C] via-[#115E72] to-[#0E7490] text-white py-6 md:py-9 shadow-md">

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-cyan-300/15 blur-3xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-orange-500/20 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">

          <div className="text-left max-w-2xl">

            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-cyan-200/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-100 mb-2.5">
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              Agenda Local • Guia de Serviços &amp; Empresas
            </span>

            <h1 className="text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-tight leading-tight text-white">
              Profissionais e Empresas da{' '}
              <span className="text-cyan-300">Nossa Cidade</span>
            </h1>

            <p className="text-cyan-50/90 text-sm md:text-base mt-1.5 leading-relaxed">
              Encontre especialistas com <strong className="text-amber-300 font-bold">Selo Indicado</strong> e empresas locais com contato direto no WhatsApp.
            </p>

          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">

            <a
              href={linkCadastro}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F97316] hover:bg-orange-600 text-white font-extrabold text-sm px-6 py-3 shadow-lg shadow-black/20 transition"
            >
              + Cadastrar meu serviço agora
            </a>

            <a
              href="#identificacoes-agenda"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-sm px-5 py-3 transition"
            >
              <span>★</span>
              <span>Selo Indicado</span>
            </a>

          </div>
        </div>
      </section>

      <section id="lista-profissionais" className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-6 md:py-8">

        {/* PROFISSIONAIS E EMPRESAS */}

        <section>

          {/* FILTROS */}

          <div className="max-w-4xl mx-auto mb-7 bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200/90 grid grid-cols-1 md:grid-cols-[1fr_260px] gap-3">

            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar profissional, empresa ou serviço..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-cyan-100 transition"
            />

            <select
              value={cidadeSelecionada}
              onChange={(event) =>
                alterarCidade(event.target.value)
              }
              aria-label="Selecionar cidade"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 focus:bg-white focus:outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-cyan-100 transition"
            >
              <option value="">Todas as cidades</option>

              {cidades.map((cidade) => (
                <option
                  key={cidade.id}
                  value={cidade.nome}
                >
                  {cidade.nome}
                </option>
              ))}
            </select>

          </div>

          {/* CARDS DE PROFISSIONAIS */}

          {loading ? (
            <p className="text-center py-12 text-slate-500">
              Carregando profissionais...
            </p>
          ) : profissionaisFiltrados.length === 0 ? (
            <p className="text-center py-12 text-slate-500">
              Nenhum profissional encontrado.
            </p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5 md:gap-5 items-stretch">

              {profissionaisFiltrados.map((item) => {
                const ehIndicadoRede =
                  item.indicado_rede === true;

                const pontoCor = corPontoCategoria(
                  item.profissao
                );

                const numeroWhatsapp =
                  item.whatsapp?.replace(/\D/g, '') || '';

                const instagram = item.instagram
                  ?.replace('@', '')
                  .replace(
                    'https://instagram.com/',
                    ''
                  )
                  .replace(
                    'https://www.instagram.com/',
                    ''
                  )
                  .replace(/\/$/, '');

                return (
                  <article
                    key={item.id}
                    className={`bg-white rounded-2xl overflow-hidden transition-all duration-200 flex flex-col min-w-0 hover:-translate-y-0.5 hover:shadow-lg ${
                      ehIndicadoRede
                        ? 'border-2 border-amber-400 shadow-md shadow-amber-950/5'
                        : 'border border-slate-200/90 shadow-sm'
                    }`}
                  >

                    {/* FOTO SEM ETIQUETAS SOBRE A IMAGEM */}

<div className="relative w-full aspect-square bg-slate-100 border-b border-slate-100 overflow-hidden">

  {item.foto_url ? (
    <Image
      src={item.foto_url}
      alt={
        item.nome_completo ||
        'Profissional da Agenda Local'
      }
      fill
      sizes="(max-width: 767px) 50vw, (max-width: 1279px) 33vw, 20vw"
      className="object-cover object-top"
    />
  ) : (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">

      <span className="text-2xl font-extrabold text-slate-300">
        {item.nome_completo?.charAt(0)?.toUpperCase() || '?'}
      </span>

      <span className="text-[11px] mt-1">
        Sem foto
      </span>

    </div>
  )}

</div>

{/* SELO ABAIXO DA FOTO — SOMENTE PARA INDICADOS */}

{ehIndicadoRede && (
  <div className="px-3 pt-3">
    <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-amber-500 to-[#F97316] text-white text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-1 shadow-sm">
      <span>★</span>
      <span>Profissional Indicado</span>
    </span>
  </div>
)}

                    {/* CONTEÚDO */}

                    <div className="p-3.5 flex flex-col flex-1 min-w-0">

                      <h3 className="text-sm md:text-[15px] font-extrabold text-slate-900 leading-snug line-clamp-2">
                        {normalizarTexto(item.nome_completo)}
                      </h3>

                      <div className="flex items-center gap-1.5 min-w-0 mt-1">

                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full shrink-0 ${pontoCor}`}
                        />

                        <p className="text-xs font-bold text-[#0E7490] leading-snug truncate">
                          {normalizarTexto(item.profissao)}
                        </p>

                      </div>

                      {item.cidade && (
                        <p className="mt-1 text-[11px] font-semibold text-slate-500 truncate">
                          {item.cidade}
                        </p>
                      )}

                      {item.descricao && (
                        <p className="text-xs text-slate-600 leading-relaxed mt-2 line-clamp-3">
                          {item.descricao}
                        </p>
                      )}

                      {/* BOTÕES DE CONTATO */}

                      <div className="flex gap-2 mt-auto pt-3.5">

                        {numeroWhatsapp && (
                          <a
                            href={`https://wa.me/55${numeroWhatsapp}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp de ${item.nome_completo}`}
                            title="WhatsApp"
                            className="flex-1 h-9 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition"
                          >
                            <WhatsAppIcon />

                            <span className="hidden sm:inline">
                              WhatsApp
                            </span>
                          </a>
                        )}

                        {instagram && (
                          <a
                            href={`https://instagram.com/${instagram}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Instagram de ${item.nome_completo}`}
                            title="Instagram"
                            className={`h-9 bg-slate-100 hover:bg-pink-600 text-slate-700 hover:text-white border border-slate-200 hover:border-pink-600 rounded-xl flex items-center justify-center transition ${
                              numeroWhatsapp
                                ? 'w-10 shrink-0'
                                : 'flex-1'
                            }`}
                          >
                            <InstagramIcon />
                          </a>
                        )}

                      </div>
                    </div>
                  </article>
                );
              })}

            </div>
          )}
        </section>

        {/* ÁREA INFERIOR: VITRINE DUPLA ENXUTA E BEM ESPAÇADA */}

        <section id="identificacoes-agenda" className="mt-12">

          <div className="text-center mb-6">

            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-cyan-200 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0F4C5C] mb-2">
              <span>★</span>
              <span>Identificações da Agenda Local</span>
            </span>

            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Como participar da Agenda Local
            </h2>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* CARD 1: REDE CONECTA */}

            <div className="rounded-2xl bg-gradient-to-br from-[#0F4C5C] to-[#0E7490] text-white p-5 sm:p-6 flex flex-col justify-between shadow-md">

              <div className="space-y-3">

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 text-white text-[11px] font-extrabold uppercase tracking-wide px-3 py-1">
                    <span>★</span>
                    <span>Indicado Rede Conecta</span>
                  </span>

                  <span className="text-[11px] font-bold text-amber-200">
                    Rede Conecta
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold text-white">
                  Empresários Indicados
                </h3>

                <p className="text-xs sm:text-sm text-cyan-50/90 leading-relaxed">
                  Identificação concedida pela curadoria do Portal Conecta Cidade a profissionais aprovados e participantes do grupo Empresários Indicados da Rede Conecta. O selo representa participação na rede, não sendo uma certificação ou garantia de serviços.
                </p>

                <p className="text-xs text-amber-200/95 font-medium">
                  ✓ Selo visual na Agenda Local e conexão regional.
                </p>

              </div>

              <a
                href={linkRedeConecta}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#F97316] hover:bg-orange-600 text-white font-extrabold text-xs sm:text-sm px-4 py-3 transition"
              >
                Conhecer a Rede Conecta →
              </a>

            </div>

            {/* CARD 2: AGENDA LOCAL */}

            <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col justify-between shadow-sm">

              <div className="space-y-3">

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-cyan-50 border border-cyan-200 text-[#0F4C5C] text-[11px] font-extrabold uppercase tracking-wide px-3 py-1">
                    Agenda Local
                  </span>

                  <span className="text-[11px] font-bold text-[#F97316]">
                    Divulgação Local
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Empresas e Serviços da Cidade
                </h3>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Todos os dias moradores procuram profissionais e serviços locais. Cadastre seu negócio na Agenda Local e facilite que moradores encontrem seus canais de contato.
                </p>

                <p className="text-xs text-slate-700 font-medium">
                  ✓ Cartão com foto, descrição e links diretos de WhatsApp e Instagram.
                </p>

              </div>

              <a
  href={linkCadastro}
  className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-extrabold text-xs sm:text-sm px-4 py-3 shadow-md shadow-orange-900/15 transition"
>
  Anunciar na Agenda Local →
</a>

            </div>

          </div>
        </section>

      </section>
    </main>
  );
}

/* ========================================================= */
/* ÍCONE WHATSAPP */
/* ========================================================= */

function WhatsAppIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="w-4 h-4 fill-current shrink-0"
    >
      <path d="M12.04 2a9.84 9.84 0 0 0-8.43 14.91L2 22l5.22-1.57A9.99 9.99 0 1 0 12.04 2Zm0 17.98a8.05 8.05 0 0 1-4.1-1.12l-.29-.17-3.1.93.94-3.02-.19-.31A7.94 7.94 0 1 1 12.04 20Zm4.4-5.95c-.24-.12-1.43-.7-1.65-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.02-.38-1.94-1.2-.72-.64-1.2-1.43-1.34-1.67-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.47-.4-.4-.54-.41h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.51.1.46-.07 1.43-.59 1.63-1.15.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z" />
    </svg>
  );
}

/* ========================================================= */
/* ÍCONE INSTAGRAM */
/* ========================================================= */

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="w-4 h-4 fill-none stroke-current stroke-2 shrink-0"
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
      />

      <circle
        cx="12"
        cy="12"
        r="4"
      />

      <circle
        cx="17.5"
        cy="6.5"
        r="1"
        className="fill-current stroke-none"
      />
    </svg>
  );
}

function CarregandoAgendaLocal() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-6">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-cyan-200 border-t-[#0F4C5C]" />

        <p className="mt-4 font-semibold text-[#0F4C5C]">
          Carregando Agenda Local...
        </p>
      </div>
    </main>
  );
}