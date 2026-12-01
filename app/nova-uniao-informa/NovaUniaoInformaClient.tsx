'use client';

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import InformativoCard, {
  Informativo,
} from '../../components/InformativoCard';
import { supabase } from '../../lib/supabase';

const TABELA = 'nova_uniao_informa';

type NoticiaCidade = {
  id: string;
  titulo: string;
  cidade: string | null;
  resumo: string | null;
  fonte: string | null;
  imagem_url: string | null;
  link_original: string;
  ativo: boolean;
  data_inicio: string | null;
  data_fim: string | null;
  created_at: string;
  abrangencia: string;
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

type AbrangenciaNormalizada =
  | 'cidade'
  | 'minas_gerais'
  | 'brasil'
  | 'mundo'
  | 'outro';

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

function telefoneParaLink(telefone: string): string {
  return telefone.replace(/\D/g, '');
}

function normalizarComparacao(valor?: string | null): string {
  return (valor || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizarAbrangencia(
  valor?: string | null
): AbrangenciaNormalizada {
  const texto = normalizarComparacao(valor);

  if (texto === 'cidade' || texto === 'municipal' || texto === 'local') {
    return 'cidade';
  }
  if (
    texto === 'minas_gerais' ||
    texto === 'minas gerais' ||
    texto === 'mg' ||
    texto === 'estadual'
  ) {
    return 'minas_gerais';
  }
  if (texto === 'brasil' || texto === 'nacional') {
    return 'brasil';
  }
  if (texto === 'mundo' || texto === 'internacional') {
    return 'mundo';
  }

  return 'outro';
}

function rotuloAbrangencia(noticia: NoticiaCidade): {
  texto: string;
  classe: string;
} {
  const tipo = normalizarAbrangencia(noticia.abrangencia);

  if (tipo === 'minas_gerais') {
    return {
      texto: 'Minas Gerais',
      classe: 'bg-[#FF8A00] text-white',
    };
  }
  if (tipo === 'brasil') {
    return {
      texto: 'Brasil',
      classe: 'bg-emerald-600 text-white',
    };
  }
  if (tipo === 'mundo') {
    return {
      texto: 'Mundo',
      classe: 'bg-[#12345A] text-white',
    };
  }
  if (tipo === 'cidade') {
    return {
      texto: noticia.cidade || 'Cidade',
      classe: 'bg-orange-100 text-orange-800',
    };
  }

  return {
    texto: noticia.abrangencia || 'Geral',
    classe: 'bg-slate-200 text-slate-800',
  };
}

function classificarCategoriaContato(
  categoria?: string | null
): 'saude' | 'administracao' | 'outra' {
  const texto = normalizarComparacao(categoria);

  if (texto.includes('saude')) {
    return 'saude';
  }
  if (texto.includes('administracao')) {
    return 'administracao';
  }
  return 'outra';
}

function ehCategoriaOnibus(categoria?: string | null): boolean {
  const texto = normalizarComparacao(categoria);

  return texto.includes('onibus') || texto.includes('transporte');
}

function formatarDataCurta(dataIso?: string | null): string {
  if (!dataIso) return '';
  const data = new Date(dataIso);
  if (Number.isNaN(data.getTime())) return '';
  return data.toLocaleDateString('pt-BR');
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

  const [botaoHeroAtivo, setBotaoHeroAtivo] = useState(
    'secao-noticias-cidades'
  );

  const [noticias, setNoticias] = useState<NoticiaCidade[]>([]);
  const [carregandoNoticias, setCarregandoNoticias] = useState(true);
  const [erroNoticias, setErroNoticias] = useState('');
  const [abrangenciaNoticia, setAbrangenciaNoticia] = useState<
    'todas' | 'cidade' | 'minas_gerais' | 'brasil' | 'mundo'
  >('todas');
  const [indiceRodizioNoticias, setIndiceRodizioNoticias] = useState(0);
  const [pausarRodizioNoticias, setPausarRodizioNoticias] = useState(false);
  const [noticiaEmLeitura, setNoticiaEmLeitura] =
    useState<NoticiaCidade | null>(null);

  const trilhoInformativos = useRef<HTMLDivElement>(null);
  const trilhoCidadesContatos = useRef<HTMLDivElement>(null);
  const trilhoContatos = useRef<HTMLDivElement>(null);
  const trilhoCidadesOnibus = useRef<HTMLDivElement>(null);
  const gatilhoAnteriorRef = useRef<HTMLElement | null>(null);
  const botaoFecharModalRef = useRef<HTMLButtonElement>(null);

  const [imagemComErro, setImagemComErro] = useState<Record<string, boolean>>(
    {}
  );

  const [informativos, setInformativos] = useState<Informativo[]>([]);
  const [contatosUteis, setContatosUteis] = useState<ContatoUtil[]>([]);
  const [carregandoContatos, setCarregandoContatos] = useState(true);

  const [cidades, setCidades] = useState<Cidade[]>([]);
  const [cidadeSelecionada, setCidadeSelecionada] = useState(cidadeUrl);

  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('Todas');
  const [ordenacao, setOrdenacao] = useState<
    'recentes' | 'antigos' | 'titulo'
  >('recentes');

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const abrirModalNoticia = useCallback(
    (noticia: NoticiaCidade, elementoAcionador?: HTMLElement | null) => {
      gatilhoAnteriorRef.current =
        elementoAcionador ||
        (document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null);
      setNoticiaEmLeitura(noticia);
    },
    []
  );

  const fecharModalNoticia = useCallback(() => {
    setNoticiaEmLeitura(null);
    window.requestAnimationFrame(() => {
      gatilhoAnteriorRef.current?.focus();
      gatilhoAnteriorRef.current = null;
    });
  }, []);

  useEffect(() => {
    if (!noticiaEmLeitura) return;

    botaoFecharModalRef.current?.focus();

    const aoPressionarTecla = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        fecharModalNoticia();
      }
    };

    window.addEventListener('keydown', aoPressionarTecla);
    return () => window.removeEventListener('keydown', aoPressionarTecla);
  }, [noticiaEmLeitura, fecharModalNoticia]);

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

      setCidades((data || []) as Cidade[]);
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
        .or(`publicar_em.is.null,publicar_em.lte.${hoje}`)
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
        console.error('Erro ao carregar Informa Cidade:', error);

        setErro(
          `Não foi possível carregar os informativos: ${obterMensagemErro(
            error
          )}`
        );

        setInformativos([]);
        setCarregando(false);
        return;
      }

      setInformativos((data || []) as Informativo[]);
      setCarregando(false);
    };

    void carregarInformativos();
  }, [cidadeSelecionada]);

  useEffect(() => {
    const carregarNoticias = async () => {
      setCarregandoNoticias(true);
      setErroNoticias('');
      const agora = new Date().toISOString();

      const { data, error } = await supabase
        .from('noticias_cidades')
        .select(
          'id, titulo, cidade, resumo, fonte, imagem_url, link_original, ativo, data_inicio, data_fim, created_at, abrangencia'
        )
        .eq('ativo', true)
        .or(`data_inicio.is.null,data_inicio.lte.${agora}`)
        .or(`data_fim.is.null,data_fim.gte.${agora}`)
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
  }, []);

  useEffect(() => {
    const carregarContatosUteis = async () => {
      setCarregandoContatos(true);

      let query = supabase
        .from('contatos_uteis')
        .select('id, categoria, nome, telefone, ordem, ativo, cidade')
        .eq('ativo', true);

      if (cidadeSelecionada) {
        query = query.eq('cidade', cidadeSelecionada);
      }

      const { data, error } = await query
        .order('categoria', { ascending: true })
        .order('ordem', { ascending: true });

      if (error) {
        console.error('Erro ao carregar contatos úteis:', error);
        setContatosUteis([]);
      } else {
        setContatosUteis((data || []) as ContatoUtil[]);
      }

      setCarregandoContatos(false);
    };

    void carregarContatosUteis();
  }, [cidadeSelecionada]);

  const cidadeAtualObj = useMemo(() => {
    if (!cidadeSelecionada) return null;
    const alvo = normalizarComparacao(cidadeSelecionada);
    return (
      cidades.find(
        (c) =>
          normalizarComparacao(c.nome) === alvo ||
          normalizarComparacao(c.slug) === alvo ||
          normalizarComparacao(c.id) === alvo
      ) || null
    );
  }, [cidades, cidadeSelecionada]);

  const casarCidadeNoticia = useCallback(
    (valorCidadeNoticia?: string | null): boolean => {
      if (!cidadeSelecionada) return true;
      const valor = normalizarComparacao(valorCidadeNoticia);
      if (!valor) return false;

      const candidatos = new Set<string>([
        normalizarComparacao(cidadeSelecionada),
      ]);
      if (cidadeAtualObj) {
        candidatos.add(normalizarComparacao(cidadeAtualObj.nome));
        candidatos.add(normalizarComparacao(cidadeAtualObj.slug));
        candidatos.add(normalizarComparacao(cidadeAtualObj.id));
      }

      return candidatos.has(valor);
    },
    [cidadeSelecionada, cidadeAtualObj]
  );

  const noticiasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return noticias.filter((noticia) => {
      const tipo = normalizarAbrangencia(noticia.abrangencia);

      if (cidadeSelecionada) {
        if (tipo === 'cidade') {
          if (!casarCidadeNoticia(noticia.cidade)) {
            return false;
          }
        } else if (
          tipo !== 'minas_gerais' &&
          tipo !== 'brasil' &&
          tipo !== 'mundo'
        ) {
          return false;
        }
      }

      const bateAbrangencia =
        abrangenciaNoticia === 'todas' || tipo === abrangenciaNoticia;

      const textoPesquisa = [
        noticia.titulo,
        noticia.cidade,
        noticia.resumo,
        noticia.fonte,
        noticia.abrangencia,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const bateBusca = !termo || textoPesquisa.includes(termo);

      return bateAbrangencia && bateBusca;
    });
  }, [
    noticias,
    abrangenciaNoticia,
    cidadeSelecionada,
    casarCidadeNoticia,
    busca,
  ]);

  useEffect(() => {
    setIndiceRodizioNoticias(0);
  }, [abrangenciaNoticia, cidadeSelecionada, busca, noticiasFiltradas.length]);

  const totalNoticiasFiltradas = noticiasFiltradas.length;
  const tamanhoJanelaNoticias = 5;
  const temRodizioNoticias = totalNoticiasFiltradas > tamanhoJanelaNoticias;

  useEffect(() => {
    if (!temRodizioNoticias || pausarRodizioNoticias || noticiaEmLeitura) {
      return;
    }

    const timer = window.setInterval(() => {
      setIndiceRodizioNoticias(
        (atual) => (atual + 1) % totalNoticiasFiltradas
      );
    }, 6500);

    return () => window.clearInterval(timer);
  }, [
    temRodizioNoticias,
    pausarRodizioNoticias,
    noticiaEmLeitura,
    totalNoticiasFiltradas,
  ]);

  const noticiasVisiveis = useMemo(() => {
    if (totalNoticiasFiltradas <= tamanhoJanelaNoticias) {
      return noticiasFiltradas;
    }

    const inicio = indiceRodizioNoticias % totalNoticiasFiltradas;
    return Array.from({ length: tamanhoJanelaNoticias }, (_, offset) => {
      return noticiasFiltradas[(inicio + offset) % totalNoticiasFiltradas];
    });
  }, [noticiasFiltradas, totalNoticiasFiltradas, indiceRodizioNoticias]);

  const cardsMediosNoticias = noticiasVisiveis.slice(0, 2);
  const noticiasLaterais = noticiasVisiveis.slice(2, 5);

  const avancarRodizioNoticias = (passo: -1 | 1) => {
    if (totalNoticiasFiltradas <= 1) return;
    setIndiceRodizioNoticias(
      (atual) =>
        (atual + passo + totalNoticiasFiltradas) % totalNoticiasFiltradas
    );
  };

  const rolarHorizontal = (
    ref: React.RefObject<HTMLDivElement | null>,
    direcao: -1 | 1
  ) => {
    const trilho = ref.current;
    if (!trilho) return;
    trilho.scrollBy({
      left: Math.max(260, trilho.clientWidth * 0.75) * direcao,
      behavior: 'smooth',
    });
  };

  const alterarCidade = (novaCidade: string) => {
    setCidadeSelecionada(novaCidade);

    const parametros = new URLSearchParams(searchParams.toString());

    if (novaCidade) {
      parametros.set('cidade', novaCidade);
    } else {
      parametros.delete('cidade');
    }

    const queryString = parametros.toString();

    router.replace(queryString ? `?${queryString}` : '?', {
      scroll: false,
    });
  };

  const restaurarPadrao = () => {
    setBusca('');
    setCategoria('Todas');
    setOrdenacao('recentes');
    setAbrangenciaNoticia('todas');
    setIndiceRodizioNoticias(0);
    setBotaoHeroAtivo('secao-noticias-cidades');
    alterarCidade('');
  };

  const cardsContatosPorCidade = useMemo(() => {
    const porCidade = contatosUteis.reduce<Record<string, ContatoUtil[]>>(
      (acc, contato) => {
        const nomeCidade = contato.cidade || 'Cidade não informada';
        if (!acc[nomeCidade]) acc[nomeCidade] = [];
        acc[nomeCidade].push(contato);
        return acc;
      },
      {}
    );

    return Object.keys(porCidade)
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
      .flatMap((nomeCidade) => {
        const contatosCidade = porCidade[nomeCidade];
        const lista = [
          ...contatosCidade.filter(
            (c) => classificarCategoriaContato(c.categoria) === 'saude'
          ),
          ...contatosCidade.filter(
            (c) => classificarCategoriaContato(c.categoria) === 'administracao'
          ),
          ...contatosCidade.filter(
            (c) => classificarCategoriaContato(c.categoria) === 'outra'
          ),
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
  }, [contatosUteis]);

  const categorias = useMemo(() => {
    const nomes = informativos
      .map((item) => item.categoria?.trim())
      .filter((nome): nome is string => Boolean(nome));

    return [
      'Todas',
      ...Array.from(new Set(nomes)).sort((a, b) =>
        a.localeCompare(b, 'pt-BR')
      ),
    ];
  }, [informativos]);

  const informativosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    const resultado = informativos.filter((informativo) => {
      const correspondeCategoria =
        categoria === 'Todas' || informativo.categoria === categoria;

      const textoPesquisa = [
        informativo.titulo,
        informativo.categoria,
        informativo.resumo,
        informativo.descricao,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const correspondeBusca = !termo || textoPesquisa.includes(termo);

      return correspondeCategoria && correspondeBusca;
    });

    return [...resultado].sort((a, b) => {
      if (a.destaque !== b.destaque) {
        return a.destaque ? -1 : 1;
      }

      if (ordenacao === 'titulo') {
        return a.titulo.localeCompare(b.titulo, 'pt-BR');
      }

      const dataA = new Date(
        a.publicar_em || a.created_at || 0
      ).getTime();

      const dataB = new Date(
        b.publicar_em || b.created_at || 0
      ).getTime();

      return ordenacao === 'antigos' ? dataA - dataB : dataB - dataA;
    });
  }, [busca, categoria, informativos, ordenacao]);

  const informativosOnibus = useMemo(
    () =>
      informativosFiltrados.filter((item) =>
        ehCategoriaOnibus(item.categoria)
      ),
    [informativosFiltrados]
  );

  const informativosGerais = useMemo(
    () =>
      informativosFiltrados.filter(
        (item) => !ehCategoriaOnibus(item.categoria)
      ),
    [informativosFiltrados]
  );

  const informativosOrdenados = useMemo(() => {
    const destaques = informativosGerais.filter((item) => item.destaque);
    const demais = informativosGerais.filter((item) => !item.destaque);
    return [...destaques, ...demais];
  }, [informativosGerais]);

  const irParaSecao = (id: string) => {
    setBotaoHeroAtivo(id);
    const elemento = document.getElementById(id);
    if (elemento) {
      elemento.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const urlCompartilhamentoAtual =
    typeof window !== 'undefined' ? window.location.href : '';

  return (
    <main className="min-h-screen bg-[#F3F5F8] text-slate-900">
      {/* FAIXA HERO MODERNIZADA */}
      <section className="relative overflow-hidden border-b-4 border-[#FF8A00] bg-gradient-to-br from-[#061326] via-[#0F2847] to-[#1C4875] px-4 pt-12 pb-14 text-white shadow-xl sm:px-6 md:pt-16 md:pb-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(203,213,225,0.22),_transparent_60%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-200/40 to-transparent"
        />

        <div className="relative mx-auto max-w-7xl">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-300/25 bg-white/10 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-slate-100 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              Portal Conecta Cidade • A cidade, conectada.
            </div>

            {(cidadeSelecionada ||
              busca ||
              categoria !== 'Todas' ||
              abrangenciaNoticia !== 'todas') && (
              <button
                type="button"
                onClick={restaurarPadrao}
                className="rounded-xl border border-slate-300/35 bg-white/10 px-4 py-2 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                ↺ Restaurar Padrão
              </button>
            )}
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* COLUNA ESQUERDA: TÍTULO, SUBTÍTULO E BOTÕES COM CORPO */}
            <div className="pb-2 lg:col-span-7">
              <h1 className="text-3xl font-black leading-[1.15] tracking-tight text-white drop-shadow-sm sm:text-4xl lg:text-[42px]">
                Tudo o que você precisa saber{' '}
                <span className="block text-amber-400 sm:inline">
                  em um só lugar!
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                Acompanhe notícias com leitura completa dentro do portal,
                palestras e dicas práticas, agenda de eventos regionais e
                horários de ônibus atualizados em 10 municípios de Minas
                Gerais.
              </p>

              {/* BOTÕES COM ESPAÇAMENTO, ALTURA E VISUAL DE BOTÃO MODERNO */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5 pb-2">
                {[
                  {
                    id: 'secao-noticias-cidades',
                    icone: '📰',
                    rotulo: 'Notícias',
                  },
                  {
                    id: 'secao-informativos',
                    icone: '📢',
                    rotulo: 'Informa Cidade',
                  },
                  {
                    id: 'secao-contatos-uteis',
                    icone: '📞',
                    rotulo: 'Contatos Úteis',
                  },
                  {
                    id: 'secao-horarios-onibus',
                    icone: '🚌',
                    rotulo: 'Horários de Ônibus',
                  },
                ].map((botao) => {
                  const estaAtivo = botaoHeroAtivo === botao.id;
                  return (
                    <button
                      key={botao.id}
                      type="button"
                      onClick={() => irParaSecao(botao.id)}
                      className={
                        estaAtivo
                          ? 'inline-flex min-h-[48px] min-w-[168px] items-center justify-center gap-2.5 rounded-xl bg-[#FF8A00] px-7 py-3 text-sm font-extrabold text-white shadow-lg shadow-orange-950/40 transition hover:-translate-y-0.5 hover:brightness-110'
                          : 'inline-flex min-h-[48px] min-w-[168px] items-center justify-center gap-2.5 rounded-xl border border-slate-300/35 bg-white/12 px-7 py-3 text-sm font-bold text-white shadow-md backdrop-blur-md transition hover:-translate-y-0.5 hover:border-slate-200/60 hover:bg-white/20'
                      }
                    >
                      <span>{botao.icone}</span>
                      <span>{botao.rotulo}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* COLUNA DIREITA: CARD DE PESQUISA MODERNO */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-300/25 bg-slate-950/55 p-6 text-white shadow-2xl backdrop-blur-xl sm:p-7">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="cidade-informativo"
                    className="text-xs font-extrabold uppercase tracking-wider text-slate-200"
                  >
                    📍 Selecione sua cidade (MG)
                  </label>
                  <span className="rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-1 text-[11px] font-extrabold text-amber-300">
                    {cidades.length > 0
                      ? `${cidades.length} cidades`
                      : '10 CIDADES'}
                  </span>
                </div>

                <select
                  id="cidade-informativo"
                  value={cidadeSelecionada}
                  onChange={(event) => alterarCidade(event.target.value)}
                  className="mt-2.5 h-12 w-full rounded-xl border border-slate-300/30 bg-slate-900/90 px-4 text-sm font-bold text-white outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30"
                >
                  <option value="" className="bg-slate-900 text-white">
                    Todas as cidades atendidas
                  </option>
                  {cidades.map((cidade) => (
                    <option
                      key={cidade.id}
                      value={cidade.nome}
                      className="bg-slate-900 text-white"
                    >
                      {cidade.nome} - {cidade.estado}
                    </option>
                  ))}
                </select>

                <label
                  htmlFor="busca-informativo"
                  className="mt-5 block text-xs font-bold uppercase tracking-wider text-slate-200"
                >
                  🔍 Busca rápida no portal
                </label>
                <div className="mt-2">
                  <input
                    id="busca-informativo"
                    type="search"
                    value={busca}
                    onChange={(event) => setBusca(event.target.value)}
                    placeholder="Buscar notícia, ônibus, comunicado ou serviço..."
                    className="h-12 w-full rounded-xl border border-slate-300/30 bg-slate-900/90 px-4 text-sm text-white placeholder-slate-400 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/30"
                  />
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4 text-xs">
                  <span className="text-slate-300">
                    Cidade ativa:{' '}
                    <strong className="font-extrabold text-white">
                      {cidadeSelecionada || 'Todas as cidades'}
                    </strong>
                  </span>

                  <button
                    type="button"
                    onClick={() => irParaSecao('secao-horarios-onibus')}
                    className="font-extrabold text-amber-400 transition hover:text-amber-300 hover:underline"
                  >
                    Ver ônibus →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORPO PRINCIPAL */}
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 md:py-10">
        {/* 1. NOTÍCIAS */}
        <section
          id="secao-noticias-cidades"
          aria-labelledby="titulo-noticias-cidades"
          className="space-y-5"
          onMouseEnter={() => setPausarRodizioNoticias(true)}
          onMouseLeave={() => setPausarRodizioNoticias(false)}
        >
          <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-2xl text-[#12345A] ring-1 ring-blue-100">
                📰
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="titulo-noticias-cidades"
                    className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl"
                  >
                    Conecta Cidade
                  </h2>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                    • Atualizado
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  Informações de Minas Gerais, Brasil e Mundo lidas aqui mesmo
                  no portal, com indicação da fonte.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'todas', label: 'Todas' },
                {
                  id: 'cidade',
                  label: cidadeSelecionada
                    ? `${cidadeSelecionada} - MG`
                    : 'Cidades',
                },
                { id: 'minas_gerais', label: 'Minas Gerais' },
                { id: 'brasil', label: 'Brasil' },
                { id: 'mundo', label: 'Mundo' },
              ].map((item) => {
                const ativa = abrangenciaNoticia === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setAbrangenciaNoticia(
                        item.id as typeof abrangenciaNoticia
                      )
                    }
                    className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                      ativa
                        ? 'bg-[#12345A] text-white shadow-sm'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}

              {temRodizioNoticias && (
                <div className="ml-1 flex items-center gap-1.5 border-l border-slate-200 pl-2">
                  <button
                    type="button"
                    onClick={() => avancarRodizioNoticias(-1)}
                    aria-label="Notícias anteriores no rodízio"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-extrabold text-slate-700 transition hover:bg-slate-100"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => avancarRodizioNoticias(1)}
                    aria-label="Próximas notícias no rodízio"
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-extrabold text-slate-700 transition hover:bg-slate-100"
                  >
                    →
                  </button>
                </div>
              )}
            </div>
          </div>

          {erroNoticias && (
            <p
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700"
            >
              {erroNoticias}
            </p>
          )}

          {carregandoNoticias ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-600 shadow-sm">
              Carregando notícias...
            </div>
          ) : noticiasFiltradas.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
              Nenhuma notícia disponível para o filtro selecionado.
            </div>
          ) : (
            <div className="grid items-stretch gap-6 lg:grid-cols-12">
              {cardsMediosNoticias.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
                  {cardsMediosNoticias.map((noticia) => {
                    const selo = rotuloAbrangencia(noticia);
                    return (
                      <article
                        key={noticia.id}
                        onClick={(event) =>
                          abrirModalNoticia(noticia, event.currentTarget)
                        }
                        className="flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border-2 border-slate-300/80 bg-gradient-to-b from-white via-slate-50 to-slate-100 p-4 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:border-[#12345A] hover:shadow-md"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded-md px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${selo.classe}`}
                            >
                              {selo.texto}
                            </span>
                            {noticia.created_at && (
                              <span className="text-[11px] font-medium text-slate-500">
                                {formatarDataCurta(noticia.created_at)}
                              </span>
                            )}
                          </div>

                          {noticia.imagem_url &&
                            !imagemComErro[noticia.id] && (
                              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                                <img
                                  src={noticia.imagem_url}
                                  alt={noticia.titulo}
                                  loading="lazy"
                                  onError={() =>
                                    setImagemComErro((atual) => ({
                                      ...atual,
                                      [noticia.id]: true,
                                    }))
                                  }
                                  className="aspect-[4/3] w-full object-contain"
                                />
                              </div>
                            )}

                          <h3 className="mt-3 line-clamp-2 text-base font-extrabold leading-snug text-slate-900">
                            {noticia.titulo}
                          </h3>

                          {noticia.resumo && (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                              {noticia.resumo}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-xs">
                          <span className="truncate text-slate-500">
                            {noticia.fonte ? `Fonte: ${noticia.fonte}` : ''}
                          </span>
                          <span className="shrink-0 font-extrabold text-[#12345A]">
                            Ler no portal →
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {noticiasLaterais.length > 0 && (
                <div className="flex h-full flex-col justify-between gap-3 lg:col-span-6">
                  {noticiasLaterais.map((noticia) => {
                    const selo = rotuloAbrangencia(noticia);

                    return (
                      <article
                        key={noticia.id}
                        onClick={(event) =>
                          abrirModalNoticia(noticia, event.currentTarget)
                        }
                        className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-[#12345A]/50 hover:shadow-md"
                      >
                        <div className="flex items-start gap-3">
                          {noticia.imagem_url && !imagemComErro[noticia.id] ? (
                            <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100">
                              <img
                                src={noticia.imagem_url}
                                alt={noticia.titulo}
                                loading="lazy"
                                onError={() =>
                                  setImagemComErro((atual) => ({
                                    ...atual,
                                    [noticia.id]: true,
                                  }))
                                }
                                className="h-full w-full object-contain"
                              />
                            </div>
                          ) : (
                            <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg text-slate-400">
                              📰
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`rounded-md px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${selo.classe}`}
                              >
                                {selo.texto}
                              </span>
                              {noticia.created_at && (
                                <span className="text-[10px] font-medium text-slate-400">
                                  {formatarDataCurta(noticia.created_at)}
                                </span>
                              )}
                            </div>

                            <h3 className="mt-1 line-clamp-1 text-sm font-extrabold leading-snug text-slate-900">
                              {noticia.titulo}
                            </h3>

                            {noticia.resumo && (
                              <p className="mt-0.5 line-clamp-1 text-xs leading-relaxed text-slate-600">
                                {noticia.resumo}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 text-xs">
                          <span className="truncate text-[11px] text-slate-400">
                            {noticia.fonte ? `Fonte: ${noticia.fonte}` : ''}
                          </span>

                          <span className="shrink-0 font-extrabold text-[#12345A]">
                            Ler no portal →
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* 2. INFORMA CIDADE */}
        <section id="secao-informativos" className="space-y-5">
          <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-2xl text-[#FF8A00] ring-1 ring-orange-200">
                📢
              </div>
              <div>
                <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                  Informa Cidade — Comunicados, Palestras e Serviços
                </h2>
                <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                  {informativosOrdenados.length}{' '}
                  {informativosOrdenados.length === 1
                    ? 'informativo encontrado'
                    : 'informativos encontrados'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <label className="sr-only" htmlFor="categoria-informativo">
                Filtrar por categoria
              </label>
              <select
                id="categoria-informativo"
                value={categoria}
                onChange={(event) => setCategoria(event.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 outline-none transition focus:border-[#7892AD] focus:bg-white"
              >
                {categorias.map((item) => (
                  <option key={item} value={item}>
                    {item === 'Todas' ? 'Todas as categorias' : item}
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="ordenacao-informativo">
                Ordenar informativos
              </label>
              <select
                id="ordenacao-informativo"
                value={ordenacao}
                onChange={(event) =>
                  setOrdenacao(event.target.value as typeof ordenacao)
                }
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 outline-none transition focus:border-[#7892AD] focus:bg-white"
              >
                <option value="recentes">Mais recentes</option>
                <option value="antigos">Mais antigos</option>
                <option value="titulo">Ordem alfabética</option>
              </select>
            </div>
          </div>

          {erro && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 font-semibold text-red-700"
            >
              {erro}
            </div>
          )}

          {carregando ? (
            <div className="rounded-3xl border border-slate-200 bg-white py-14 text-center shadow-sm">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-orange-200 border-t-[#FF8A00]" />
              <p className="mt-4 font-semibold text-slate-600">
                Carregando informativos...
              </p>
            </div>
          ) : informativosOrdenados.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <h3 className="text-xl font-bold text-slate-800">
                Nenhum informativo encontrado
              </h3>
              <p className="mt-2 text-slate-500">
                Tente alterar a busca, a cidade ou selecionar outra categoria.
              </p>
            </div>
          ) : (
            <div className="relative">
              <div
                ref={trilhoInformativos}
                className="grid grid-flow-col grid-rows-2 auto-cols-[240px] gap-4 overflow-x-auto pb-3 sm:auto-cols-[260px] md:grid-flow-row md:grid-cols-4 md:grid-rows-none md:overflow-visible"
              >
                {informativosOrdenados.map((informativo, indice) => (
                  <div
                    key={informativo.id}
                    className={
                      indice >= 8
                        ? 'md:hidden'
                        : 'min-w-0'
                    }
                  >
                    <InformativoCard informativo={informativo} />
                  </div>
                ))}
              </div>

              {informativosOrdenados.length > 8 && (
                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => rolarHorizontal(trilhoInformativos, -1)}
                    aria-label="Voltar informativos"
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-800 shadow-sm transition hover:bg-slate-50"
                  >
                    ← Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => rolarHorizontal(trilhoInformativos, 1)}
                    aria-label="Avançar para mais informativos à direita"
                    className="rounded-xl bg-[#12345A] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0B2948]"
                  >
                    Mais informativos →
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 3. CONTATOS ÚTEIS — MANTIDO SEM ALTERAÇÕES */}
        <section
          id="secao-contatos-uteis"
          aria-labelledby="titulo-contatos-uteis"
          className="space-y-5"
        >
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-700 ring-1 ring-emerald-200">
                  📞
                </div>
                <div>
                  <h2
                    id="titulo-contatos-uteis"
                    className="text-xl font-black text-slate-900 sm:text-2xl"
                  >
                    Contatos Úteis — Saúde e Administração Pública
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                    Escolha a cidade por rolagem e toque no telefone para
                    ligar.
                  </p>
                </div>
              </div>

              {cardsContatosPorCidade.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => rolarHorizontal(trilhoContatos, -1)}
                    className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-800 transition hover:bg-slate-100"
                    aria-label="Contatos anteriores"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => rolarHorizontal(trilhoContatos, 1)}
                    className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-800 transition hover:bg-slate-100"
                    aria-label="Próximos contatos"
                  >
                    →
                  </button>
                </div>
              )}
            </div>

            {cidades.length > 0 && (
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                <div
                  ref={trilhoCidadesContatos}
                  className="flex flex-1 gap-2 overflow-x-auto pb-1"
                  aria-label="Selecionar cidade nos contatos úteis por rolagem"
                >
                  <button
                    type="button"
                    onClick={() => alterarCidade('')}
                    className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                      cidadeSelecionada === ''
                        ? 'bg-[#0B57F0] text-white shadow-sm'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Todas
                  </button>
                  {cidades.map((cidade) => {
                    const ativa = cidadeSelecionada === cidade.nome;
                    return (
                      <button
                        key={cidade.id}
                        type="button"
                        onClick={() => alterarCidade(cidade.nome)}
                        className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                          ativa
                            ? 'bg-[#0B57F0] text-white shadow-sm'
                            : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {cidade.nome}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => rolarHorizontal(trilhoCidadesContatos, 1)}
                  aria-label="Rolar cidades de contatos úteis para a direita"
                  className="shrink-0 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
                >
                  →
                </button>
              </div>
            )}
          </div>

          {carregandoContatos ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              Carregando contatos...
            </div>
          ) : cardsContatosPorCidade.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
              Nenhum contato disponível.
            </div>
          ) : (
            <div
              ref={trilhoContatos}
              className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2"
            >
              {cardsContatosPorCidade.map((card) => (
                <div
                  key={`${card.nomeCidade}-${card.indice}`}
                  className="w-[290px] max-w-[330px] shrink-0 snap-start rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:w-[315px]"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-extrabold text-[#0B57F0]">
                      📍 {card.nomeCidade}
                    </span>
                    {card.total > 1 && (
                      <span className="text-xs font-bold text-slate-400">
                        {card.indice + 1}/{card.total}
                      </span>
                    )}
                  </div>

                  {card.contatos.map((contato, posicao) => {
                    const anterior = card.contatos[posicao - 1];
                    const tipoAtual = classificarCategoriaContato(
                      contato.categoria
                    );
                    const tipoAnterior = anterior
                      ? classificarCategoriaContato(anterior.categoria)
                      : null;
                    const categoriaExibida =
                      contato.categoria?.trim() || 'Outros';
                    const categoriaAnterior =
                      anterior?.categoria?.trim() || 'Outros';
                    const mostrarTitulo =
                      !anterior ||
                      tipoAtual !== tipoAnterior ||
                      (tipoAtual === 'outra' &&
                        categoriaExibida !== categoriaAnterior);
                    const numero = telefoneParaLink(contato.telefone || '');

                    const tituloCabecalho =
                      tipoAtual === 'saude'
                        ? `🏥 ${categoriaExibida}`
                        : tipoAtual === 'administracao'
                          ? `🏛️ ${categoriaExibida}`
                          : `📞 ${categoriaExibida}`;

                    const corDestaque =
                      tipoAtual === 'saude'
                        ? 'text-emerald-700'
                        : tipoAtual === 'administracao'
                          ? 'text-[#0B57F0]'
                          : 'text-slate-800';

                    return (
                      <div
                        key={contato.id}
                        className="border-b border-slate-100 last:border-0"
                      >
                        {mostrarTitulo && (
                          <p
                            className={`mt-2.5 mb-1 text-xs font-extrabold uppercase tracking-wide ${corDestaque}`}
                          >
                            {tituloCabecalho}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-3 py-2 text-sm">
                          <span className="font-medium text-slate-700">
                            {contato.nome}
                          </span>

                          {contato.telefone ? (
                            <a
                              href={numero ? `tel:${numero}` : undefined}
                              className={`whitespace-nowrap rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-extrabold hover:underline ${corDestaque}`}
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
          )}
        </section>

        {/* 4. HORÁRIOS DE ÔNIBUS */}
        <section id="secao-horarios-onibus" className="space-y-5">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-2xl text-[#FF8A00] ring-1 ring-amber-200">
                🚌
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900 sm:text-2xl">
                  Horários de Ônibus — 10 Cidades Mineiras
                </h2>
                <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                  Consulte linhas, itinerários e tabelas de referência por
                  município.
                </p>
              </div>
            </div>

            {cidades.length > 0 && (
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                <div
                  ref={trilhoCidadesOnibus}
                  className="flex flex-1 gap-2 overflow-x-auto pb-1"
                  aria-label="Selecionar cidade nos horários de ônibus por rolagem"
                >
                  <button
                    type="button"
                    onClick={() => alterarCidade('')}
                    className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                      cidadeSelecionada === ''
                        ? 'bg-[#0B57F0] text-white shadow-sm'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Todas
                  </button>
                  {cidades.map((cidade) => {
                    const ativa = cidadeSelecionada === cidade.nome;
                    return (
                      <button
                        key={cidade.id}
                        type="button"
                        onClick={() => alterarCidade(cidade.nome)}
                        className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                          ativa
                            ? 'bg-[#0B57F0] text-white shadow-sm'
                            : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {cidade.nome}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => rolarHorizontal(trilhoCidadesOnibus, 1)}
                  aria-label="Rolar cidades de ônibus para a direita"
                  className="shrink-0 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
                >
                  →
                </button>
              </div>
            )}
          </div>

          {carregando ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 shadow-sm">
              Carregando horários de ônibus...
            </div>
          ) : informativosOnibus.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-amber-300 bg-white px-6 py-10 text-center text-sm text-slate-600">
              {cidadeSelecionada
                ? `Nenhuma tabela de horários cadastrada para ${cidadeSelecionada} no momento.`
                : 'Nenhuma tabela de horários de ônibus disponível no momento.'}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {informativosOnibus.map((informativo) => (
                <InformativoCard
                  key={informativo.id}
                  informativo={informativo}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* MODAL DE LEITURA NA MESMA TELA */}
      {noticiaEmLeitura && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-noticia-titulo"
          aria-describedby="modal-noticia-corpo"
          onClick={fecharModalNoticia}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl focus:outline-none"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-6 py-4">
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${
                  rotuloAbrangencia(noticiaEmLeitura).classe
                }`}
              >
                {rotuloAbrangencia(noticiaEmLeitura).texto}
              </span>

              <button
                ref={botaoFecharModalRef}
                type="button"
                onClick={fecharModalNoticia}
                aria-label="Fechar leitura da notícia"
                className="rounded-full bg-slate-200 px-3.5 py-1.5 text-xs font-extrabold text-slate-800 transition hover:bg-slate-300 focus:outline-none focus:ring-2 focus:ring-[#12345A]"
              >
                ✕ Fechar leitura
              </button>
            </div>

            <div
              id="modal-noticia-corpo"
              className="space-y-4 overflow-y-auto px-6 py-6"
            >
              {noticiaEmLeitura.imagem_url &&
                !imagemComErro[noticiaEmLeitura.id] && (
                  <img
                    src={noticiaEmLeitura.imagem_url}
                    alt={noticiaEmLeitura.titulo}
                    onError={() =>
                      setImagemComErro((atual) => ({
                        ...atual,
                        [noticiaEmLeitura.id]: true,
                      }))
                    }
                    className="max-h-72 w-full rounded-2xl bg-slate-100 object-contain"
                  />
                )}

              <h3
                id="modal-noticia-titulo"
                className="text-2xl font-extrabold leading-snug text-slate-900"
              >
                {noticiaEmLeitura.titulo}
              </h3>

              {noticiaEmLeitura.resumo ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {noticiaEmLeitura.resumo}
                </p>
              ) : (
                <p className="text-sm text-slate-500">
                  Resumo não informado para esta publicação.
                </p>
              )}

              {(noticiaEmLeitura.fonte ||
                noticiaEmLeitura.link_original ||
                urlCompartilhamentoAtual) && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  {noticiaEmLeitura.fonte && (
                    <p className="text-xs font-bold text-slate-700">
                      Fonte: {noticiaEmLeitura.fonte}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    {noticiaEmLeitura.link_original && (
                      <a
                        href={noticiaEmLeitura.link_original}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-extrabold text-slate-800 transition hover:bg-slate-100"
                      >
                        Acessar fonte original ↗
                      </a>
                    )}

                    <a
                      href={`https://whatsapp.com/send?text=${encodeURIComponent(
                        `${noticiaEmLeitura.titulo}${
                          urlCompartilhamentoAtual
                            ? ` - ${urlCompartilhamentoAtual}`
                            : ''
                        }`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
                    >
                      📲 Compartilhar no WhatsApp
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function CarregandoInformaCidade() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#F3F5F8] px-6">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-orange-200 border-t-[#FF8A00]" />
        <p className="mt-4 font-semibold text-slate-700">
          Carregando Informa Cidade...
        </p>
      </div>
    </main>
  );
}