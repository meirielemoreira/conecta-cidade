'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import InformativoCard, {
  Informativo,
} from '../../components/InformativoCard';
import { supabase } from '../../lib/supabase';

const TABELA = 'nova_uniao_informa';

type NoticiaCidade = {
  id: string;
  titulo: string;
  cidade: string;
  resumo: string | null;
  fonte: string | null;
  imagem_url: string | null;
  link_original: string;
  ativo: boolean;
  data_inicio: string | null;
  data_fim: string | null;
  created_at: string;
};

type Cidade = {
  id: string;
  nome: string;
  slug: string;
  estado: string;
};

function obterDataAtual(): string {
  const agora = new Date();
  const diferencaFuso = agora.getTimezoneOffset() * 60 * 1000;
  const dataLocal = new Date(agora.getTime() - diferencaFuso);

  return dataLocal.toISOString().split('T')[0];
}

function obterMensagemErro(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error
  ) {
    return String(
      (error as { message?: unknown }).message ||
        'Erro desconhecido.'
    );
  }

  return 'Ocorreu um erro inesperado.';
}

export default function NovaUniaoInformaPage() {
  return (
    <Suspense fallback={<CarregandoInformaCidade />}>
      <NovaUniaoInformaConteudo />
    </Suspense>
  );
}

function NovaUniaoInformaConteudo() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const cidadeUrl = searchParams.get('cidade') || '';

  const [noticias, setNoticias] = useState<NoticiaCidade[]>([]);
  const [carregandoNoticias, setCarregandoNoticias] = useState(true);
  const [erroNoticias, setErroNoticias] = useState('');
  const trilhoNoticias = useRef<HTMLDivElement>(null);
  const [pausarRotacao, setPausarRotacao] = useState(false);
  const [imagemComErro, setImagemComErro] = useState<Record<string, boolean>>({});

  const [informativos, setInformativos] = useState<
    Informativo[]
  >([]);

  const [cidades, setCidades] = useState<Cidade[]>([]);
  const [cidadeSelecionada, setCidadeSelecionada] =
    useState(cidadeUrl);

  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('Todas');
  const [ordenacao, setOrdenacao] = useState<
    'recentes' | 'antigos' | 'titulo'
  >('recentes');

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    setCidadeSelecionada(cidadeUrl);
  }, [cidadeUrl]);

  useEffect(() => {
    const carregarCidades = async () => {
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

      setCidades(data || []);
    };

    void carregarCidades();
  }, []);

  useEffect(() => {
    const carregarInformativos = async () => {
      setCarregando(true);
      setErro('');

      const hoje = obterDataAtual();

      let query = supabase
        .from(TABELA)
        .select('*')
        .eq('ativo', true)
        .lte('publicar_em', hoje)
        .or(
          `encerrar_publicacao_em.is.null,encerrar_publicacao_em.gte.${hoje}`
        );

      if (cidadeSelecionada) {
        query = query.eq('cidade', cidadeSelecionada);
      }

      const { data, error } = await query
        .order('destaque', { ascending: false })
        .order('publicar_em', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        console.error(
          'Erro ao carregar Informa Cidade:',
          error
        );

        setErro(
          `Não foi possível carregar os informativos: ${obterMensagemErro(
            error
          )}`
        );

        setInformativos([]);
        setCarregando(false);
        return;
      }

      setInformativos(
        (data || []) as Informativo[]
      );

      setCarregando(false);
    };

    void carregarInformativos();
  }, [cidadeSelecionada]);

  useEffect(() => {
    const carregarNoticias = async () => {
      setCarregandoNoticias(true);
      setErroNoticias('');
      const agora = new Date().toISOString();
      let consulta = supabase
        .from('noticias_cidades')
        .select('id, titulo, cidade, resumo, fonte, imagem_url, link_original, ativo, data_inicio, data_fim, created_at')
        .eq('ativo', true)
        .or(`data_inicio.is.null,data_inicio.lte.${agora}`)
        .or(`data_fim.is.null,data_fim.gte.${agora}`);

      if (cidadeSelecionada) consulta = consulta.eq('cidade', cidadeSelecionada);

      const { data, error } = await consulta
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        console.error('Erro ao carregar notícias:', error);
        setErroNoticias('Não foi possível carregar as notícias no momento.');
        setNoticias([]);
      } else {
        setNoticias((data || []) as NoticiaCidade[]);
      }
      setCarregandoNoticias(false);
    };

    void carregarNoticias();
  }, [cidadeSelecionada]);

  const moverNoticias = (direcao: -1 | 1) => {
    const trilho = trilhoNoticias.current;
    if (!trilho) return;
    const cartao = trilho.querySelector<HTMLElement>('[data-noticia-card]');
    const distancia = cartao ? cartao.offsetWidth + 16 : 260;
    trilho.scrollBy({ left: distancia * direcao, behavior: 'smooth' });
  };

  // O carrossel só gira quando há conteúdo fora da área visível.
  // A pausa evita que o movimento atrapalhe quem está lendo ou usando as setas.
  useEffect(() => {
    if (pausarRotacao || noticias.length < 2 || carregandoNoticias) return;

    const intervalo = window.setInterval(() => {
      const trilho = trilhoNoticias.current;
      if (!trilho || trilho.scrollWidth <= trilho.clientWidth + 2) return;

      const cartao = trilho.querySelector<HTMLElement>('[data-noticia-card]');
      const distancia = cartao ? cartao.offsetWidth + 16 : 260;
      const chegouAoFim = trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 4;
      trilho.scrollTo({ left: chegouAoFim ? 0 : trilho.scrollLeft + distancia, behavior: 'smooth' });
    }, 6000);

    return () => window.clearInterval(intervalo);
  }, [pausarRotacao, noticias.length, carregandoNoticias]);

  const alterarCidade = (novaCidade: string) => {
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
      {
        scroll: false,
      }
    );
  };

  const categorias = useMemo(() => {
    const nomes = informativos
      .map((item) => item.categoria?.trim())
      .filter(
        (nome): nome is string =>
          Boolean(nome)
      );

    return [
      'Todas',
      ...Array.from(new Set(nomes)).sort((a, b) =>
        a.localeCompare(b, 'pt-BR')
      ),
    ];
  }, [informativos]);

  const informativosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    const resultado = informativos.filter(
      (informativo) => {
        const correspondeCategoria =
          categoria === 'Todas' ||
          informativo.categoria === categoria;

        const textoPesquisa = [
          informativo.titulo,
          informativo.categoria,
          informativo.resumo,
          informativo.descricao,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        const correspondeBusca =
          !termo || textoPesquisa.includes(termo);

        return (
          correspondeCategoria &&
          correspondeBusca
        );
      }
    );

    return [...resultado].sort((a, b) => {
      if (a.destaque !== b.destaque) {
        return a.destaque ? -1 : 1;
      }

      if (ordenacao === 'titulo') {
        return a.titulo.localeCompare(
          b.titulo,
          'pt-BR'
        );
      }

      const dataA = new Date(
        a.publicar_em ||
          a.created_at ||
          0
      ).getTime();

      const dataB = new Date(
        b.publicar_em ||
          b.created_at ||
          0
      ).getTime();

      return ordenacao === 'antigos'
        ? dataA - dataB
        : dataB - dataA;
    });
  }, [
    busca,
    categoria,
    informativos,
    ordenacao,
  ]);

  const destaques = informativosFiltrados.filter(
    (item) => item.destaque
  );

  const demais = informativosFiltrados.filter(
    (item) => !item.destaque
  );

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="bg-slate-950 px-6 py-16 text-white md:py-24">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-orange-300">
            Conecta Cidade
          </p>

          <h1 className="mt-3 text-4xl font-black md:text-6xl">
            Informa Cidade
          </h1>

          <p className="mt-5 max-w-3xl text-base leading-relaxed text-slate-300 md:text-lg">
            Notícias, comunicados, campanhas, eventos e
            informações importantes das cidades atendidas pelo portal.
          </p>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white px-6 py-6 shadow-sm">
        <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-[minmax(0,1fr)_220px_240px_220px]">
          <label
            className="sr-only"
            htmlFor="busca-informativo"
          >
            Pesquisar informativos
          </label>

          <input
            id="busca-informativo"
            type="search"
            value={busca}
            onChange={(event) =>
              setBusca(event.target.value)
            }
            placeholder="Pesquisar notícia, comunicado ou informação..."
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          />

          <label
            className="sr-only"
            htmlFor="cidade-informativo"
          >
            Filtrar por cidade
          </label>

          <select
            id="cidade-informativo"
            value={cidadeSelecionada}
            onChange={(event) =>
              alterarCidade(event.target.value)
            }
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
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

          <label
            className="sr-only"
            htmlFor="categoria-informativo"
          >
            Filtrar por categoria
          </label>

          <select
            id="categoria-informativo"
            value={categoria}
            onChange={(event) =>
              setCategoria(event.target.value)
            }
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          >
            {categorias.map((item) => (
              <option key={item} value={item}>
                {item === 'Todas'
                  ? 'Todas as categorias'
                  : item}
              </option>
            ))}
          </select>

          <label
            className="sr-only"
            htmlFor="ordenacao-informativo"
          >
            Ordenar informativos
          </label>

          <select
            id="ordenacao-informativo"
            value={ordenacao}
            onChange={(event) =>
              setOrdenacao(
                event.target.value as typeof ordenacao
              )
            }
            className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
          >
            <option value="recentes">
              Mais recentes
            </option>

            <option value="antigos">
              Mais antigos
            </option>

            <option value="titulo">
              Ordem alfabética
            </option>
          </select>
        </div>
      </section>

      <section aria-labelledby="titulo-noticias-cidades" className="border-b border-slate-200 bg-white px-6 py-10 md:py-12">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-orange-600">Acompanhe sua região</p>
              <h2 id="titulo-noticias-cidades" className="mt-1 text-2xl font-black text-slate-900 md:text-3xl">Notícias das Cidades</h2>
              <p className="mt-2 text-sm text-slate-600">Publicações de fontes externas. Acesse a notícia original para saber mais.</p>
            </div>
            {noticias.length > 0 && (
              <div className="flex gap-2">
                <button type="button" aria-label="Ver notícias anteriores" onClick={() => moverNoticias(-1)} className="rounded-full border border-slate-300 bg-white px-4 py-2 font-bold text-slate-800 hover:bg-slate-100">←</button>
                <button type="button" aria-label="Ver próximas notícias" onClick={() => moverNoticias(1)} className="rounded-full border border-slate-300 bg-white px-4 py-2 font-bold text-slate-800 hover:bg-slate-100">→</button>
              </div>
            )}
          </div>
          {erroNoticias && <p role="alert" className="text-sm text-red-700">{erroNoticias}</p>}
          {carregandoNoticias ? (
            <p className="py-6 text-sm text-slate-600">Carregando notícias...</p>
          ) : noticias.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 px-5 py-7 text-sm text-slate-500">Nenhuma notícia disponível no momento.</p>
          ) : (
            <div ref={trilhoNoticias} className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4" aria-label="Carrossel de notícias das cidades" onMouseEnter={() => setPausarRotacao(true)} onMouseLeave={() => setPausarRotacao(false)} onFocusCapture={() => setPausarRotacao(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPausarRotacao(false); }} onTouchStart={() => setPausarRotacao(true)} onTouchEnd={() => setPausarRotacao(false)}>
              {noticias.map((noticia) => (
                <article key={noticia.id} data-noticia-card className="flex w-[220px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:w-[235px] lg:w-[calc((100%-64px)/5)]">
                  <div className="flex h-32 items-center justify-center bg-slate-100">
                    {noticia.imagem_url && !imagemComErro[noticia.id] ? (
                      <img src={noticia.imagem_url} alt="" loading="lazy" onError={() => setImagemComErro(atual => ({ ...atual, [noticia.id]: true }))} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 px-3 text-center" aria-label="Imagem padrão do Informa Cidade">
                        <span className="text-2xl" aria-hidden="true">▣</span>
                        <span className="mt-1 text-xs font-black tracking-wide text-blue-900">INFORMA CIDADE</span>
                        <span className="mt-1 text-[10px] font-semibold text-orange-700">NOTÍCIAS DA REGIÃO</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-orange-700">{noticia.cidade}</p>
                    <h3 className="mt-2 line-clamp-3 text-sm font-extrabold leading-snug text-slate-900">{noticia.titulo}</h3>
                    {noticia.resumo && <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">{noticia.resumo}</p>}
                    {noticia.fonte && <p className="mt-3 text-xs text-slate-500">Fonte: {noticia.fonte}</p>}
                    <a href={noticia.link_original} target="_blank" rel="noopener noreferrer" className="mt-auto pt-4 text-sm font-bold text-blue-700 underline underline-offset-2 hover:text-blue-900">Ver publicação original ↗</a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="px-6 py-12 md:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <h2 className="text-3xl font-black text-slate-900">
              Informativos
            </h2>

            <p className="mt-2 text-slate-600">
              {informativosFiltrados.length}{' '}
              {informativosFiltrados.length === 1
                ? 'resultado encontrado'
                : 'resultados encontrados'}
            </p>
          </div>

          {erro && (
            <div
              role="alert"
              className="mb-8 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 font-semibold text-red-700"
            >
              {erro}
            </div>
          )}

          {carregando ? (
            <div className="py-20 text-center">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-orange-200 border-t-orange-600" />

              <p className="mt-4 font-semibold text-slate-600">
                Carregando informativos...
              </p>
            </div>
          ) : informativosFiltrados.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
              <h3 className="text-xl font-bold text-slate-800">
                Nenhum informativo encontrado
              </h3>

              <p className="mt-2 text-slate-500">
                Tente alterar a busca, a cidade ou selecionar
                outra categoria.
              </p>
            </div>
          ) : (
            <div className="space-y-14">
              {destaques.length > 0 && (
                <section>
                  <div className="mb-6">
                    <p className="text-sm font-extrabold uppercase tracking-[0.15em] text-amber-600">
                      Prioridade
                    </p>

                    <h3 className="mt-1 text-2xl font-black text-slate-900">
                      Informações em destaque
                    </h3>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    {destaques.map(
                      (informativo) => (
                        <InformativoCard
                          key={informativo.id}
                          informativo={informativo}
                        />
                      )
                    )}
                  </div>
                </section>
              )}

              {demais.length > 0 && (
                <section>
                  {destaques.length > 0 && (
                    <h3 className="mb-6 text-2xl font-black text-slate-900">
                      Mais informações
                    </h3>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    {demais.map(
                      (informativo) => (
                        <InformativoCard
                          key={informativo.id}
                          informativo={informativo}
                        />
                      )
                    )}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function CarregandoInformaCidade() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-6">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-orange-200 border-t-orange-600" />

        <p className="mt-4 font-semibold text-slate-700">
          Carregando Informa Cidade...
        </p>
      </div>
    </main>
  );
}
