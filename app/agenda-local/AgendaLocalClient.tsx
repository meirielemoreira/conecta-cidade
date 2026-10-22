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
};

type ContatoUtil = {
  id: string;
  categoria: string;
  nome: string;
  telefone: string;
  ordem: number;
  ativo: boolean;
  cidade?: string | null;
};

type Cidade = {
  id: string;
  nome: string;
  slug: string;
  estado: string;
};

function telefoneParaLink(telefone: string) {
  return telefone.replace(/\D/g, '');
}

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

  const [contatosUteis, setContatosUteis] =
    useState<ContatoUtil[]>([]);

  const [cidades, setCidades] =
    useState<Cidade[]>([]);

  const [cidadeSelecionada, setCidadeSelecionada] =
    useState(cidadeUrl);

  const [busca, setBusca] = useState('');

  const [loading, setLoading] =
    useState(true);

  const [loadingContatos, setLoadingContatos] =
    useState(true);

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
    carregarContatosUteis();
  }, [cidadeSelecionada]);

  async function carregarCidades() {
    const { data, error } = await supabase
      .from('cidades')
      .select('id, nome, slug, estado')
      .eq('ativa', true)
      .order('nome', { ascending: true });

    if (error) {
      console.error(
        'Erro ao carregar cidades:',
        error
      );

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
      query = query.eq(
        'cidade',
        cidadeSelecionada
      );
    }

    const { data, error } = await query
      .order(
        'data_cadastro',
        { ascending: false }
      );

    if (error) {
      console.error(
        'Erro ao carregar profissionais:',
        error
      );

      setProfissionais([]);
    } else {
      setProfissionais(
        (data || []) as Profissional[]
      );
    }

    setLoading(false);
  }

  /*
   * =====================================================
   * CONTATOS ÚTEIS
   * =====================================================
   */

  async function carregarContatosUteis() {
    setLoadingContatos(true);

    let query = supabase
      .from('contatos_uteis')
      .select(
        'id, categoria, nome, telefone, ordem, ativo, cidade'
      )
      .eq('ativo', true);

    if (cidadeSelecionada) {
      query = query.eq(
        'cidade',
        cidadeSelecionada
      );
    }

    const { data, error } = await query
      .order(
        'categoria',
        { ascending: true }
      )
      .order(
        'ordem',
        { ascending: true }
      );

    if (error) {
      console.error(
        'Erro ao carregar contatos úteis:',
        error
      );

      setContatosUteis([]);
    } else {
      setContatosUteis(
        (data || []) as ContatoUtil[]
      );
    }

    setLoadingContatos(false);
  }

  /*
   * =====================================================
   * ALTERAR CIDADE
   * =====================================================
   */

  function alterarCidade(novaCidade: string) {
    setCidadeSelecionada(novaCidade);

    const parametros =
      new URLSearchParams(
        searchParams.toString()
      );

    if (novaCidade) {
      parametros.set(
        'cidade',
        novaCidade
      );
    } else {
      parametros.delete('cidade');
    }

    const queryString =
      parametros.toString();

    router.replace(
      queryString
        ? `?${queryString}`
        : '?',
      {
        scroll: false,
      }
    );
  }

  /*
   * =====================================================
   * BUSCA
   * =====================================================
   */

  const profissionaisFiltrados =
    useMemo(() => {
      const termo =
        busca.trim().toLowerCase();

      if (!termo) {
        return profissionais;
      }

      return profissionais.filter(
        (item) =>
          item.nome_completo
            ?.toLowerCase()
            .includes(termo) ||
          item.profissao
            ?.toLowerCase()
            .includes(termo) ||
          item.descricao
            ?.toLowerCase()
            .includes(termo) ||
          item.cidade
            ?.toLowerCase()
            .includes(termo)
      );
    }, [profissionais, busca]);

  /*
   * =====================================================
   * CONTATOS POR CATEGORIA
   * =====================================================
   */

  const contatosSaude = useMemo(
    () =>
      contatosUteis.filter(
        (contato) =>
          contato.categoria === 'Saúde'
      ),
    [contatosUteis]
  );

  const contatosAdministracao =
    useMemo(
      () =>
        contatosUteis.filter(
          (contato) =>
            contato.categoria ===
            'Administração Pública'
        ),
      [contatosUteis]
    );

  /*
   * =====================================================
   * PÁGINA
   * =====================================================
   */

  return (
    <main className="bg-slate-50 min-h-screen">

      {/* HERO */}
      <section className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white py-6 md:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">

          <h1 className="text-3xl md:text-4xl font-extrabold">
            Agenda Local
          </h1>

          <p className="text-emerald-100 text-sm md:text-base mt-1">
            Profissionais, serviços e contatos úteis da sua cidade
          </p>

        </div>
      </section>

      <section className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-6">

 {/* ================================================= */}
{/* CONTATOS ÚTEIS POR CIDADE (CARROSSEL) */}
{/* ================================================= */}

<div className="mb-8">

  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4">

    <h2 className="text-xl font-bold text-slate-900">
      Contatos úteis
    </h2>

    <div className="flex items-center gap-2">

      <select
        value={cidadeSelecionada}
        onChange={(event) => alterarCidade(event.target.value)}
        aria-label="Filtrar contatos úteis por cidade"
        className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-700 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
      >
        <option value="">Todas as cidades</option>
        {cidades.map((cidade) => (
          <option key={cidade.id} value={cidade.nome}>
            {cidade.nome}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={() => {
          const el = document.getElementById('carrossel-contatos');
          if (el) el.scrollBy({ left: -el.clientWidth * 0.8, behavior: 'smooth' });
        }}
        className="rounded-full bg-white border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
        aria-label="Contatos anteriores"
      >
        ←
      </button>

      <button
        type="button"
        onClick={() => {
          const el = document.getElementById('carrossel-contatos');
          if (el) el.scrollBy({ left: el.clientWidth * 0.8, behavior: 'smooth' });
        }}
        className="rounded-full bg-white border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
        aria-label="Próximos contatos"
      >
        →
      </button>

    </div>
  </div>

  {loadingContatos ? (

    <p className="text-sm text-slate-500">
      Carregando contatos...
    </p>

  ) : (
    (() => {
      // Agrupa por cidade
      const porCidade = contatosUteis.reduce<Record<string, ContatoUtil[]>>(
        (acc, contato) => {
          const nomeCidade = contato.cidade || 'Cidade não informada';
          if (!acc[nomeCidade]) acc[nomeCidade] = [];
          acc[nomeCidade].push(contato);
          return acc;
        },
        {}
      );

      // Cidades em ordem alfabética; Saúde primeiro, depois Administração Pública;
      // no máximo 5 contatos por card (a ordem interna vem da coluna "ordem")
      const cards = Object.keys(porCidade)
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .flatMap((nomeCidade) => {
          const lista = [
            ...porCidade[nomeCidade].filter((c) => c.categoria === 'Saúde'),
            ...porCidade[nomeCidade].filter((c) => c.categoria === 'Administração Pública'),
          ];

          const partes: ContatoUtil[][] = [];
          for (let i = 0; i < lista.length; i += 5) {
            partes.push(lista.slice(i, i + 5));
          }

          return partes.map((contatos, indice) => ({
            nomeCidade,
            contatos,
            indice,
            total: partes.length,
          }));
        });

      if (cards.length === 0) {
        return (
          <p className="text-sm text-slate-500">
            Nenhum contato disponível.
          </p>
        );
      }

      return (
        <div
          id="carrossel-contatos"
          className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory"
        >
          {cards.map((card) => (
            <div
              key={`${card.nomeCidade}-${card.indice}`}
              className="min-w-[280px] max-w-[320px] flex-shrink-0 snap-start bg-white rounded-2xl shadow-sm border border-slate-200 p-4"
            >

              <h3 className="text-lg font-extrabold text-emerald-700 mb-3 text-center">
                {card.nomeCidade}
                {card.total > 1 && (
                  <span className="ml-2 text-xs font-semibold text-slate-400">
                    {card.indice + 1}/{card.total}
                  </span>
                )}
              </h3>

              {card.contatos.map((contato, posicao) => {
                const anterior = card.contatos[posicao - 1];
                const mostrarTitulo =
                  !anterior || anterior.categoria !== contato.categoria;
                const ehSaude = contato.categoria === 'Saúde';
                const numero = telefoneParaLink(contato.telefone || '');

                return (
                  <div
                    key={contato.id}
                    className="border-b border-slate-100 last:border-0"
                  >

                    {mostrarTitulo && (
                      <p
                        className={`text-xs font-bold uppercase tracking-wide mt-2 mb-1 ${
                          ehSaude ? 'text-green-700' : 'text-blue-700'
                        }`}
                      >
                        {ehSaude ? '🏥 Saúde' : '🏛️ Administração Pública'}
                      </p>
                    )}

                    <div className="flex justify-between items-center gap-3 text-sm py-1.5">

                      <span className="font-medium text-slate-700">
                        {contato.nome}
                      </span>

                      {contato.telefone ? (
                        <a
                          href={numero ? `tel:${numero}` : undefined}
                          className={`font-semibold whitespace-nowrap hover:underline ${
                            ehSaude ? 'text-green-700' : 'text-blue-700'
                          }`}
                        >
                          {contato.telefone}
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Sem telefone
                        </span>
                      )}

                    </div>

                  </div>
                );
              })}

            </div>
          ))}
        </div>
      );
    })()
  )}

  {/* AGENDA LOCAL - card de chamada (mantido do código atual) */}
  <div className="mt-6 bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex flex-col">

    <h2 className="text-lg font-bold text-emerald-700 mb-2">
      Agenda Local
    </h2>

    <p className="text-sm text-slate-600 leading-relaxed">
      Seus clientes estão procurando por você.
    </p>

    <p className="text-sm text-orange-600 font-medium leading-relaxed mt-1">
      Todos os dias moradores procuram profissionais e serviços
      locais na sua cidade.
    </p>

    <a
      href={
        cidadeSelecionada
          ? `/agenda-local/cadastro?cidade=${encodeURIComponent(
              cidadeSelecionada
            )}`
          : '/agenda-local/cadastro'
      }
      className="mt-3 block w-full bg-emerald-600 hover:bg-emerald-700 text-white text-center py-2.5 px-3 rounded-xl font-semibold text-sm transition"
    >
      🚀 Cadastrar meu serviço agora
    </a>

  </div>

</div>

        {/* ================================================= */}
        {/* PROFISSIONAIS */}
        {/* ================================================= */}

        <section>

          <div className="text-center mb-5">

            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              Profissionais e Empresas
            </h2>

            <p className="text-sm md:text-base text-slate-600 mt-1">
              Encontre pedreiros, eletricistas, manicures, reboque e muito mais.
            </p>

          </div>

          {/* FILTROS */}
          <div className="max-w-3xl mx-auto mb-6 grid grid-cols-1 md:grid-cols-[1fr_260px] gap-3">

            <input
              type="text"
              value={busca}
              onChange={(e) =>
                setBusca(e.target.value)
              }
              placeholder="Pesquisar profissional ou serviço..."
              className="
                w-full
                bg-white
                border
                border-slate-300
                rounded-xl
                px-4
                py-3
                text-sm
                focus:outline-none
                focus:border-emerald-500
                focus:ring-2
                focus:ring-emerald-100
              "
            />

            <select
              value={cidadeSelecionada}
              onChange={(event) =>
                alterarCidade(
                  event.target.value
                )
              }
              aria-label="Selecionar cidade"
              className="
                w-full
                bg-white
                border
                border-slate-300
                rounded-xl
                px-4
                py-3
                text-sm
                text-slate-700
                focus:outline-none
                focus:border-emerald-500
                focus:ring-2
                focus:ring-emerald-100
              "
            >

              <option value="">
                Todas as cidades
              </option>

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

          {/* ================================================= */}
          {/* CARDS */}
          {/* ================================================= */}

          {loading ? (

            <p className="text-center py-12 text-slate-500">
              Carregando profissionais...
            </p>

          ) : profissionaisFiltrados.length === 0 ? (

            <p className="text-center py-12 text-slate-500">
              Nenhum profissional encontrado.
            </p>

          ) : (

            <div
              className="
                grid
                grid-cols-2
                md:grid-cols-3
                xl:grid-cols-5
                gap-3
                md:gap-4
                items-stretch
              "
            >

              {profissionaisFiltrados.map(
                (item) => {

                  const numeroWhatsapp =
                    item.whatsapp
                      ?.replace(/\D/g, '') ||
                    '';

                  const instagram =
                    item.instagram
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
                      className="
                        bg-white
                        rounded-2xl
                        shadow-sm
                        border
                        border-slate-200
                        overflow-hidden
                        hover:shadow-md
                        transition
                        flex
                        flex-col
                        min-w-0
                      "
                    >

                      {/* FOTO */}
                      <div className="relative w-full h-32 sm:h-36 md:h-40 bg-white border-b border-slate-100">

                        {item.foto_url ? (

                          <Image
                            src={item.foto_url}
                            alt={
                              item.nome_completo ||
                              'Profissional da Agenda Local'
                            }
                            fill
                            sizes="
                              (max-width: 767px) 50vw,
                              (max-width: 1279px) 33vw,
                              20vw
                            "
                            className="object-contain p-1"
                          />

                        ) : (

                          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                            Sem foto
                          </div>

                        )}

                      </div>

                      {/* CONTEÚDO */}
                      <div className="p-3 flex flex-col flex-1 min-w-0">

                        {/* NOME */}
                        <h3
                          className="
                            text-sm
                            md:text-[15px]
                            font-extrabold
                            text-slate-900
                            leading-tight
                            line-clamp-2
                          "
                        >
                          {normalizarTexto(
                            item.nome_completo
                          )}
                        </h3>

                        {/* PROFISSÃO */}
                        <p
                          className="
                            text-xs
                            md:text-sm
                            text-emerald-700
                            font-semibold
                            leading-snug
                            mt-1
                            line-clamp-2
                          "
                        >
                          {normalizarTexto(
                            item.profissao
                          )}
                        </p>

                        {/* CIDADE */}
                        {item.cidade && (
                          <p className="mt-1 text-xs font-medium text-slate-500">
                            {item.cidade}
                          </p>
                        )}

                        {/* DESCRIÇÃO */}
                        {item.descricao && (

                          <p
                            className="
                              text-xs
                              text-slate-600
                              leading-relaxed
                              mt-2
                              line-clamp-3
                            "
                          >
                            {item.descricao}
                          </p>

                        )}

                        {/* BOTÕES */}
                        <div className="flex gap-2 mt-auto pt-3">

                          {/* WHATSAPP */}
                          {numeroWhatsapp && (

                            <a
                              href={`https://wa.me/55${numeroWhatsapp}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`WhatsApp de ${item.nome_completo}`}
                              title="WhatsApp"
                              className="
                                flex-1
                                h-9
                                bg-green-600
                                hover:bg-green-700
                                text-white
                                rounded-xl
                                flex
                                items-center
                                justify-center
                                transition
                              "
                            >
                              <WhatsAppIcon />
                            </a>

                          )}

                          {/* INSTAGRAM */}
                          {instagram && (

                            <a
                              href={`https://instagram.com/${instagram}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Instagram de ${item.nome_completo}`}
                              title="Instagram"
                              className="
                                flex-1
                                h-9
                                bg-pink-600
                                hover:bg-pink-700
                                text-white
                                rounded-xl
                                flex
                                items-center
                                justify-center
                                transition
                              "
                            >
                              <InstagramIcon />
                            </a>

                          )}

                        </div>

                      </div>

                    </article>

                  );
                }
              )}

            </div>

          )}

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
      className="w-5 h-5 fill-current"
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
      className="w-5 h-5 fill-none stroke-current stroke-2"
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
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />

        <p className="mt-4 font-semibold text-slate-700">
          Carregando Agenda Local...
        </p>
      </div>
    </main>
  );
}
