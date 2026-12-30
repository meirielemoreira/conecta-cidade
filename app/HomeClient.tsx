'use client';

import Image from 'next/image';
import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabase';
import InstallAppPrompt from '../components/InstallAppPrompt';

type Anuncio = {
  id: string;
  titulo: string;
  nome_loja: string | null;
  preco: number | null;
  imagens: unknown;
  plano_usado: string | null;
  categoria?: string | null;
  cidade?: string | null;
  telefone?: string | null;
  instagram?: string | null;
  destaque?: boolean | null;
};

type BannerHome = {
  id: string;
  titulo: string;
  descricao?: string | null;
  imagem_url: string;
  link_destino: string | null;
  tipo: 'publicidade' | 'institucional';
  local_exibicao?: 'banner_superior' | 'dicas' | string | null;
  ativo: boolean;
  ordem: number;
  data_inicio: string | null;
  data_fim: string | null;
  created_at?: string;
};

type NoticiaConectaCidade = {
  id: string;
  titulo: string;
  resumo?: string | null;
  fonte?: string | null;
  abrangencia?: string | null;
  imagem_url?: string | null;
  capa_url?: string | null;
  foto_url?: string | null;
  imagem?: string | null;
  imagens?: unknown;
  publicar_em?: string | null;
  encerrar_publicacao_em?: string | null;
  destaque?: boolean | null;
  created_at?: string;
  cidade?: string | null;
};

type InformativoCidade = {
  id: string;
  titulo: string;
  resumo?: string | null;
  fonte?: string | null;
  categoria?: string | null;
  imagem_url?: string | null;
  capa_url?: string | null;
  foto_url?: string | null;
  imagem?: string | null;
  imagens?: unknown;
  publicar_em?: string | null;
  encerrar_publicacao_em?: string | null;
  destaque?: boolean | null;
  created_at?: string;
  cidade?: string | null;
};

type Profissional = {
  id: string;
  nome_completo: string;
  profissao: string;
  foto_url?: string | null;
  descricao?: string | null;
  whatsapp?: string | null;
  instagram?: string | null;
  cidade?: string | null;
  indicado?: boolean | null;
  profissional_indicado?: boolean | null;
  selo_indicado?: boolean | null;
};

type Cidade = {
  id: string;
  nome: string;
  slug: string;
  estado: string;
};

type AbaDestaque = {
  nome: string;
  categoriaBanco: string;
  rota: string;
  faixa: string;
  gradienteFaixa: string;
  imagemPadrao: string;
};

const pilulasCategorias = [
  {
    href: '/nova-uniao-informa',
    label: 'Informa Cidade',
    subtitulo: 'Notícias e informações',
  },
  {
    href: '/morar-construir',
    label: 'Morar & Construir',
    subtitulo: 'Imóveis, lotes e fazendas',
  },
  {
    href: '/motores-rodas',
    label: 'Motores & Rodas',
    subtitulo: 'Veículos e serviços',
  },
  {
    href: '/promocoes',
    label: 'Comércio Local',
    subtitulo: 'Lojas, produtos e promoções',
  },
  {
    href: '/direto-do-produtor',
    label: 'Direto do Produtor',
    subtitulo: 'Produtos direto de quem faz',
  },
  {
    href: '/onde-role',
    label: 'Onde é o Rolê?',
    subtitulo: 'Eventos e diversão',
  },
  {
    href: '/agenda-local',
    label: 'Agenda Local',
    subtitulo: 'Encontre profissionais',
  },
];

const abasDestaque: AbaDestaque[] = [
  {
    nome: 'Morar & Construir',
    categoriaBanco: 'Morar & Construir',
    rota: '/morar-construir',
    faixa: 'MORAR & CONSTRUIR',
    gradienteFaixa: 'bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600',
    imagemPadrao: '/images/categorias/morar-construir.webp',
  },
  {
    nome: 'Motores & Rodas',
    categoriaBanco: 'Motores & Rodas',
    rota: '/motores-rodas',
    faixa: 'MOTORES & RODAS',
    gradienteFaixa: 'bg-gradient-to-r from-red-700 via-red-600 to-rose-600',
    imagemPadrao: '/images/categorias/motores-rodas.webp',
  },
  {
    nome: 'Comércio Local',
    categoriaBanco: 'Promoções',
    rota: '/promocoes',
    faixa: 'COMÉRCIO LOCAL',
    gradienteFaixa: 'bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-[#FF8A3D]',
    imagemPadrao: '/images/categorias/promocoes.webp',
  },
  {
    nome: 'Onde é o Rolê',
    categoriaBanco: 'Onde é o Rolê?',
    rota: '/onde-role',
    faixa: 'ONDE É O ROLÊ',
    gradienteFaixa: 'bg-gradient-to-r from-purple-700 via-purple-600 to-fuchsia-600',
    imagemPadrao: '/images/categorias/onde-role.webp',
  },
  {
    nome: 'Direto do Produtor',
    categoriaBanco: 'Direto do Produtor',
    rota: '/direto-do-produtor',
    faixa: 'DIRETO DO PRODUTOR',
    gradienteFaixa: 'bg-gradient-to-r from-emerald-800 via-green-700 to-teal-600',
    imagemPadrao: '/images/categorias/direto-do-produtor.webp',
  },
];

function obterPrimeiraImagem(imagens: unknown): string | null {
  if (Array.isArray(imagens)) {
    const primeiraImagem = imagens[0];

    return typeof primeiraImagem === 'string' &&
      primeiraImagem.trim().length > 0
      ? primeiraImagem
      : null;
  }

  if (typeof imagens === 'string') {
    const valor = imagens.trim();

    if (!valor) {
      return null;
    }

    if (
      valor.startsWith('http://') ||
      valor.startsWith('https://') ||
      valor.startsWith('/')
    ) {
      return valor;
    }

    try {
      const convertido = JSON.parse(valor);

      if (
        Array.isArray(convertido) &&
        typeof convertido[0] === 'string'
      ) {
        return convertido[0];
      }
    } catch {
      return null;
    }
  }

  return null;
}

function obterImagemNoticia(noticia: Record<string, unknown>): string {
  const candidatos = [
    noticia.imagem_url,
    noticia.capa_url,
    noticia.foto_url,
    noticia.imagem,
  ];

  for (const item of candidatos) {
    if (typeof item === 'string' && item.trim().length > 0) {
      return item.trim();
    }
  }

  const deArray = obterPrimeiraImagem(noticia.imagens);
  if (deArray) {
    return deArray;
  }

  return '/images/categorias/nova-uniao-informa.png';
}

function formatarSubtituloNoticia(noticia: NoticiaConectaCidade, cidadeFiltro: string): string {
  if (noticia.fonte) {
    return `Fonte: ${noticia.fonte}`;
  }
  const abr = (noticia.abrangencia || '').toLowerCase();
  if (abr.includes('minas')) return 'Minas Gerais';
  if (abr.includes('brasil')) return 'Brasil';
  if (abr.includes('mundo')) return 'Mundo';
  return `${noticia.cidade || cidadeFiltro || 'Região'} • MG`;
}

function formatarPreco(preco: number | null | undefined): string | null {
  if (preco === null || preco === undefined) {
    return null;
  }

  return preco.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function obterRotaCategoria(categoria?: string | null): string {
  switch (categoria) {
    case 'Morar & Construir':
      return '/morar-construir';

    case 'Motores & Rodas':
      return '/motores-rodas';

    case 'Promoções':
      return '/promocoes';

    case 'Direto do Produtor':
      return '/direto-do-produtor';

    case 'Onde é o Rolê?':
    case 'Onde é o Rolê':
      return '/onde-role';

    case 'Nova União Informa':
      return '/nova-uniao-informa';

    default:
      return '/';
  }
}

function ehPlanoPago(plano?: string | null): boolean {
  const normalizado = plano?.trim().toLowerCase() || '';
  return (
    normalizado === 'impulso' ||
    normalizado === 'vitrine' ||
    normalizado === 'exclusivo' ||
    normalizado === 'premium' ||
    normalizado === 'patrocinado'
  );
}

function ehAnuncioEmDestaque(anuncio: Anuncio): boolean {
  return anuncio.destaque === true || ehPlanoPago(anuncio.plano_usado);
}

function possuiSeloIndicado(profissional: Profissional): boolean {
  return Boolean(
    profissional.indicado === true ||
      profissional.profissional_indicado === true ||
      profissional.selo_indicado === true
  );
}

export default function Home() {
  const router = useRouter();

  const [termoBusca, setTermoBusca] = useState('');
  const [cidadeSelecionada, setCidadeSelecionada] = useState('');
  const [cidades, setCidades] = useState<Cidade[]>([]);
  const [patrocinadores, setPatrocinadores] = useState<Anuncio[]>([]);
  const [bannersHome, setBannersHome] = useState<BannerHome[]>([]);
  const [noticiasConecta, setNoticiasConecta] = useState<NoticiaConectaCidade[]>([]);
  const [informativosHome, setInformativosHome] = useState<InformativoCidade[]>([]);
  const [profissionaisAgenda, setProfissionaisAgenda] = useState<Profissional[]>([]);
  const [loadingNoticiasConecta, setLoadingNoticiasConecta] = useState(true);
  const [loadingProfissionais, setLoadingProfissionais] = useState(true);
  const [indiceBannerHero, setIndiceBannerHero] = useState(0);
  const [indiceNoticiaRotativa, setIndiceNoticiaRotativa] = useState(0);
  const [pausarNoticias, setPausarNoticias] = useState(false);
  const [indiceProfissionalRotativo, setIndiceProfissionalRotativo] = useState(0);
  const [pausarProfissionais, setPausarProfissionais] = useState(false);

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
    const carregarPatrocinadores = async () => {
      let query = supabase
        .from('anuncios')
        .select(`
          id,
          titulo,
          nome_loja,
          preco,
          imagens,
          plano_usado,
          categoria,
          cidade,
          telefone,
          instagram,
          destaque
        `)
        .eq('aprovado', true)
        .eq('ativo', true);

      if (cidadeSelecionada) {
        query = query.eq('cidade', cidadeSelecionada);
      }

      const { data, error } = await query.order('created_at', {
        ascending: false,
      });

      if (error) {
        console.error('Erro ao carregar patrocinadores:', error);
        setPatrocinadores([]);
        return;
      }

      const pagantes = (data || []).filter((anuncio) =>
        ehPlanoPago(anuncio.plano_usado)
      );

      setPatrocinadores(pagantes);
    };

    // 1. CONECTA CIDADE (Minas Gerais, Brasil e Mundo) -> vai para o card azul ao lado da Agenda Local
    const carregarNoticiasConectaCidade = async () => {
      setLoadingNoticiasConecta(true);

      const agora = new Date();
      const hojeLocal = new Date(
        agora.getTime() - agora.getTimezoneOffset() * 60 * 1000
      )
        .toISOString()
        .split('T')[0];

      const { data, error } = await supabase
        .from('noticias_cidades')
        .select('*')
        .eq('ativo', true)
        .order('created_at', { ascending: false });

      if (error) {
        if (error.message || error.code) {
          console.warn('Aviso ao carregar notícias Conecta Cidade:', error.message || error.code);
        }
        setNoticiasConecta([]);
        setLoadingNoticiasConecta(false);
        return;
      }

      const lista = ((data || []) as NoticiaConectaCidade[]).filter((item) => {
        const pubOk = !item.publicar_em || String(item.publicar_em).slice(0, 10) <= hojeLocal;
        const encOk =
          !item.encerrar_publicacao_em ||
          String(item.encerrar_publicacao_em).slice(0, 10) >= hojeLocal;
        return pubOk && encOk;
      });

      const filtradas = cidadeSelecionada
        ? lista.filter((item) => {
            const abr = (item.abrangencia || '').toLowerCase();
            const ehRegionalOuGlobal =
              abr.includes('minas') ||
              abr.includes('brasil') ||
              abr.includes('mundo');
            return ehRegionalOuGlobal || item.cidade === cidadeSelecionada;
          })
        : lista;

      setNoticiasConecta(filtradas);
      setIndiceNoticiaRotativa(0);
      setLoadingNoticiasConecta(false);
    };

    // 2. INFORMA CIDADE (Comunicados, Palestras e Serviços) -> vai para os 4 cards de DICAS
    const carregarInformativos = async () => {
      const agora = new Date();
      const hojeLocal = new Date(
        agora.getTime() - agora.getTimezoneOffset() * 60 * 1000
      )
        .toISOString()
        .split('T')[0];

      const { data, error } = await supabase
        .from('nova_uniao_informa')
        .select('*')
        .eq('ativo', true)
        .or(`publicar_em.is.null,publicar_em.lte.${hojeLocal}`)
        .or(
          `encerrar_publicacao_em.is.null,encerrar_publicacao_em.gte.${hojeLocal}`
        )
        .order('destaque', { ascending: false })
        .order('publicar_em', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erro ao carregar Informa Cidade (Dicas):', error);
        setInformativosHome([]);
      } else {
        const filtrados = cidadeSelecionada
          ? ((data || []) as InformativoCidade[]).filter(
              (item) => item.cidade === cidadeSelecionada
            )
          : ((data || []) as InformativoCidade[]);
        setInformativosHome(filtrados);
      }
    };

    const carregarProfissionais = async () => {
      setLoadingProfissionais(true);

      let query = supabase
        .from('agenda_local')
        .select(`
          id,
          nome_completo,
          profissao,
          foto_url,
          descricao,
          whatsapp,
          instagram,
          cidade
        `)
        .eq('aprovado', true)
        .eq('ativo', true);

      if (cidadeSelecionada) {
        query = query.eq('cidade', cidadeSelecionada);
      }

      const { data, error } = await query.order('data_cadastro', {
        ascending: false,
      });

      if (error) {
        console.error('Erro ao carregar profissionais da Agenda Local:', error);
        setProfissionaisAgenda([]);
      } else {
        setProfissionaisAgenda(data || []);
      }

      setLoadingProfissionais(false);
    };

    void carregarPatrocinadores();
    void carregarNoticiasConectaCidade();
    void carregarInformativos();
    void carregarProfissionais();
  }, [cidadeSelecionada]);

  useEffect(() => {
    const carregarBannersHome = async () => {
      const { data, error } = await supabase
        .from('banners_home')
        .select('*')
        .eq('ativo', true)
        .order('ordem', { ascending: true })
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erro ao carregar banners da Home:', error);
        setBannersHome([]);
        return;
      }

      const agora = Date.now();

      const bannersValidos = ((data ?? []) as BannerHome[]).filter((banner) => {
        const inicio = banner.data_inicio
          ? new Date(banner.data_inicio).getTime()
          : null;

        const fim = banner.data_fim
          ? new Date(banner.data_fim).getTime()
          : null;

        return (
          (inicio === null || inicio <= agora) &&
          (fim === null || fim >= agora)
        );
      });

      setBannersHome(bannersValidos);
    };

    void carregarBannersHome();
  }, []);

  const bannersExibidos = bannersHome.filter(
    (banner) => !banner.local_exibicao || banner.local_exibicao === 'banner_superior'
  );

  useEffect(() => {
    if (bannersExibidos.length <= 1) {
      setIndiceBannerHero(0);
      return;
    }

    const intervaloBanner = window.setInterval(() => {
      setIndiceBannerHero((indiceAtual) =>
        (indiceAtual + 1) % bannersExibidos.length
      );
    }, 7000);

    return () => {
      window.clearInterval(intervaloBanner);
    };
  }, [bannersExibidos.length]);

  useEffect(() => {
    if (noticiasConecta.length <= 2 || pausarNoticias) {
      return;
    }

    const intervalo = window.setInterval(() => {
      setIndiceNoticiaRotativa((atual) => (atual + 2) % noticiasConecta.length);
    }, 18000);

    return () => {
      window.clearInterval(intervalo);
    };
  }, [noticiasConecta.length, pausarNoticias]);

  // ROTATIVIDADE AUTOMÁTICA DA AGENDA LOCAL
  useEffect(() => {
    if (profissionaisAgenda.length <= 4 || pausarProfissionais) {
      return;
    }

    const intervaloProfissionais = window.setInterval(() => {
      setIndiceProfissionalRotativo(
        (atual) => (atual + 4) % profissionaisAgenda.length
      );
    }, 10000);

    return () => {
      window.clearInterval(intervaloProfissionais);
    };
  }, [profissionaisAgenda.length, pausarProfissionais]);

  const bannerHeroAtual =
    bannersExibidos.length > 0
      ? bannersExibidos[indiceBannerHero % bannersExibidos.length]
      : null;

  const imagemBannerHero = bannerHeroAtual?.imagem_url || null;
  const linkBannerHero = bannerHeroAtual?.link_destino || '/anunciar';

  const ceusPorBanner = [
    {
      ceu: 'from-[#BDE3FF] via-[#EAF6FF] to-[#FFF7D6]',
      sol: 'bg-[#FFD93D] shadow-[0_0_35px_20px_rgba(255,217,61,0.55)]',
      solPos: 'right-8 top-1/2 -translate-y-1/2',
      nuvem: 'bg-white/80',
      nome: 'Manhã',
    },
    {
      ceu: 'from-[#7EC8FF] via-[#A8DCFF] to-[#FFE9A8]',
      sol: 'bg-[#FF9F1C] shadow-[0_0_35px_20px_rgba(255,159,28,0.55)]',
      solPos: 'right-10 top-1/2 -translate-y-1/2',
      nuvem: 'bg-white/70',
      nome: 'Tarde',
    },
    {
      ceu: 'from-[#FF8A3D] via-[#FF5E7A] to-[#7A3FF2]',
      sol: 'bg-[#FFE27A] shadow-[0_0_40px_25px_rgba(255,226,122,0.6)]',
      solPos: 'right-1/2 top-1/2 -translate-y-1/2 translate-x-1/2',
      nuvem: 'bg-white/30',
      nome: 'Entardecer',
    },
    {
      ceu: 'from-[#0A2540] via-[#123F6B] to-[#2A6CBF]',
      sol: 'bg-[#FFE9A8] shadow-[0_0_35px_20px_rgba(255,233,168,0.4)]',
      solPos: 'right-8 top-1/2 -translate-y-1/2',
      nuvem: 'bg-white/20',
      nome: 'Noite',
    },
  ];

  const ceuAtual = ceusPorBanner[
    indiceBannerHero % ceusPorBanner.length
  ];

  const bannerAnterior = () => {
    if (bannersExibidos.length <= 1) return;

    setIndiceBannerHero((indiceAtual) =>
      indiceAtual === 0
        ? bannersExibidos.length - 1
        : indiceAtual - 1
    );
  };

  const proximoBanner = () => {
    if (bannersExibidos.length <= 1) return;

    setIndiceBannerHero(
      (indiceAtual) => (indiceAtual + 1) % bannersExibidos.length
    );
  };

  // 2 notícias rotativas do CONECTA CIDADE (Minas Gerais, Brasil e Mundo)
  const noticiasRotativasVisiveis: NoticiaConectaCidade[] =
    noticiasConecta.length === 0
      ? []
      : noticiasConecta.length <= 2
        ? noticiasConecta
        : [
            noticiasConecta[indiceNoticiaRotativa % noticiasConecta.length],
            noticiasConecta[(indiceNoticiaRotativa + 1) % noticiasConecta.length],
          ];

  // 4 cards de DICAS puxando direto do INFORMA CIDADE (nova_uniao_informa)
  const noticiasParaDicas: InformativoCidade[] = informativosHome.slice(0, 4);

  // 4 cards rotativos de TODOS os profissionais da Agenda Local
  const ateQuatroProfissionais: Profissional[] =
    profissionaisAgenda.length <= 4
      ? profissionaisAgenda
      : Array.from({ length: 4 }, (_, i) =>
          profissionaisAgenda[
            (indiceProfissionalRotativo + i) % profissionaisAgenda.length
          ]
        );

  const pesquisar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const termo = termoBusca.trim().toLowerCase();
    const parametroCidade = cidadeSelecionada
      ? `?cidade=${encodeURIComponent(cidadeSelecionada)}`
      : '';

    if (!termo) {
      return;
    }

    if (
      termo.includes('casa') ||
      termo.includes('imóvel') ||
      termo.includes('imovel') ||
      termo.includes('apartamento') ||
      termo.includes('terreno') ||
      termo.includes('construção') ||
      termo.includes('construcao')
    ) {
      router.push(`/morar-construir${parametroCidade}`);
      return;
    }

    if (
      termo.includes('carro') ||
      termo.includes('moto') ||
      termo.includes('veículo') ||
      termo.includes('veiculo') ||
      termo.includes('oficina')
    ) {
      router.push(`/motores-rodas${parametroCidade}`);
      return;
    }

    if (
      termo.includes('queijo') ||
      termo.includes('horta') ||
      termo.includes('fruta') ||
      termo.includes('mel') ||
      termo.includes('produtor') ||
      termo.includes('artesanato')
    ) {
      router.push(`/direto-do-produtor${parametroCidade}`);
      return;
    }

    if (
      termo.includes('festa') ||
      termo.includes('evento') ||
      termo.includes('show') ||
      termo.includes('rolê') ||
      termo.includes('role')
    ) {
      router.push(`/onde-role${parametroCidade}`);
      return;
    }

    if (
      termo.includes('pedreiro') ||
      termo.includes('eletricista') ||
      termo.includes('manicure') ||
      termo.includes('profissional') ||
      termo.includes('serviço') ||
      termo.includes('servico')
    ) {
      router.push(`/agenda-local${parametroCidade}`);
      return;
    }

    router.push(`/promocoes${parametroCidade}`);
  };

  const queryCidade = cidadeSelecionada
    ? `?cidade=${encodeURIComponent(cidadeSelecionada)}`
    : '';

  const faixasTopDicas = [
    'bg-gradient-to-r from-purple-800 via-purple-600 to-fuchsia-600',
    'bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-[#FF8A3D]',
    'bg-gradient-to-r from-[#0A2540] via-[#123F6B] to-[#1E5AA8]',
    'bg-gradient-to-r from-emerald-800 via-emerald-600 to-teal-500',
  ];

  return (
    <main className="bg-[#F2F4F7] text-slate-900">
      {/* HERO METÁLICA ESCOVADA */}
      <section className="mx-auto max-w-7xl px-3 pt-5 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-[#2E6BB0] bg-gradient-to-br from-[#0A2540] via-[#123F6B] to-[#1E5AA8] p-4 pb-16 text-white shadow-xl sm:p-6 sm:pb-16 lg:pb-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent"
          />

          <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-center">
            {/* METADE ESQUERDA CENTRALIZADA */}
            <div className="flex flex-col items-center text-center">
              <div className="inline-flex h-8 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 text-xs font-semibold text-white">
                <span className="h-2 w-2 rounded-full bg-[#EA580C]" />
                <span>Sua cidade conectada a novas oportunidades</span>
              </div>

              <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-[34px] lg:leading-tight">
                Várias cidades{' '}
                <span className="bg-gradient-to-b from-[#FF8A3D] via-[#EA580C] to-[#C2410C] bg-clip-text text-transparent">
                  conectadas
                </span>{' '}
                em um só lugar
              </h1>

              <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-[#CBDFF3] sm:text-sm">
                Anuncie e encontre imóveis, veículos, serviços, comércios locais e produtos direto do produtor.
              </p>

              {/* BUSCA ÚNICA DENTRO DA HERO */}
              <form
                onSubmit={pesquisar}
                className="mt-4 flex w-full max-w-xl flex-col gap-2 sm:flex-row"
              >
                <input
                  type="text"
                  value={termoBusca}
                  onChange={(event) => setTermoBusca(event.target.value)}
                  placeholder="Buscar anúncios, horários de ônibus, empresas..."
                  className="h-10 min-w-0 flex-1 rounded-xl border border-[#D7E2F0] bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#FF8A3D] focus:outline-none"
                />

                <select
                  value={cidadeSelecionada}
                  onChange={(event) => setCidadeSelecionada(event.target.value)}
                  aria-label="Selecionar cidade"
                  className="h-10 min-w-0 rounded-xl border border-[#D7E2F0] bg-white px-3 text-sm font-medium text-[#0A2540] focus:border-[#2E6BB0] focus:outline-none sm:w-40"
                >
                  <option value="">Todas as cidades</option>
                  {cidades.map((cidade) => (
                    <option key={cidade.id} value={cidade.nome}>
                      {cidade.nome}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="h-10 shrink-0 rounded-xl border border-[#2E6BB0] bg-[#0B2A5B] px-4 text-sm font-semibold text-white transition hover:bg-[#0A2540]"
                >
                  Buscar
                </button>
              </form>

              {/* BOTÕES PRINCIPAIS */}
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/anunciar"
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-gradient-to-b from-[#FF8A3D] via-[#EA580C] to-[#C2410C] px-5 text-xs font-bold text-white shadow-sm transition hover:brightness-105 sm:text-sm"
                >
                  Anunciar Grátis
                </Link>

              <Link
                  href="/planos"
                  style={{ color: '#0A2540' }}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#D7E2F0] bg-white px-5 text-xs font-semibold text-[#0A2540] transition hover:bg-[#F2F4F7] sm:text-sm"
                >
                  Destaque seu negócio
                </Link>
              </div>
            </div>

            {/* METADE DIREITA: BANNER COM CÉU ROTATIVO */}
            <div className="flex flex-col justify-center">
              {imagemBannerHero && bannerHeroAtual ? (
                <div className="space-y-2.5">
                  <div className="group/banner relative overflow-hidden rounded-2xl border border-white/60 bg-white shadow-xl transition-all duration-500 hover:border-[#FF8A3D]">
                    {/* FAIXA DO CÉU, SOL E NUVENS */}
                    <div
                      className={`relative h-[52px] overflow-hidden bg-gradient-to-r transition-all duration-1000 ${ceuAtual.ceu}`}
                    >
                      <span
                        className={`absolute h-11 w-11 rounded-full transition-all duration-1000 ${ceuAtual.sol} ${ceuAtual.solPos}`}
                      />

                      <span className={`absolute left-5 top-3 h-3 w-16 rounded-full blur-[1px] ${ceuAtual.nuvem}`} />
                      <span className={`absolute left-12 top-7 h-2.5 w-12 rounded-full blur-[1px] ${ceuAtual.nuvem}`} />
                      <span className={`absolute left-1/3 top-2 h-2.5 w-10 rounded-full blur-[1px] ${ceuAtual.nuvem}`} />

                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/50 bg-white/25 text-white shadow-lg backdrop-blur-md">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
                            <rect x="4" y="7" width="16" height="14" rx="2" />
                            <path d="M9 7V3h6v4M8 11h3v3H8zm5 0h3v3h-3zm-5 5h3v3H8zm5 0h3v3h-3z" />
                          </svg>
                        </div>
                      </div>

                      <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
                        <span className="h-1.5 w-5 rounded-full bg-[#EA580C]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
                      </div>
                    </div>

                    {/* IMAGEM DO ANÚNCIO E TÍTULO */}
                    <Link
                      href={linkBannerHero}
                      aria-label={`Abrir banner: ${bannerHeroAtual.titulo}`}
                      className="relative block aspect-[16/9] max-h-[290px] w-full overflow-hidden bg-white sm:max-h-[320px]"
                    >
                      <CardImage
                        src={imagemBannerHero}
                        alt={bannerHeroAtual.titulo}
                        sizes="(max-width: 1024px) 100vw, 560px"
                        className="object-contain bg-white"
                        priority={indiceBannerHero === 0}
                      />
                    </Link>

                    {/* SETAS DE NAVEGAÇÃO */}
                    {bannersExibidos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={bannerAnterior}
                          aria-label="Banner anterior"
                          className="absolute left-2.5 top-[calc(50%+26px)] z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-[#0A2540]/85 text-2xl leading-none text-white shadow-md transition hover:scale-110 hover:bg-[#EA580C]"
                        >
                          ‹
                        </button>

                        <button
                          type="button"
                          onClick={proximoBanner}
                          aria-label="Próximo banner"
                          className="absolute right-2.5 top-[calc(50%+26px)] z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/50 bg-[#EA580C] text-2xl leading-none text-white shadow-md transition hover:scale-110 hover:bg-[#C2410C]"
                        >
                          ›
                        </button>
                      </>
                    )}
                  </div>

                  {/* INDICADORES DOS BANNERS */}
                  {bannersExibidos.length > 1 && (
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-1.5">
                        {bannersExibidos.map((banner, indice) => (
                          <button
                            key={banner.id}
                            type="button"
                            onClick={() => setIndiceBannerHero(indice)}
                            aria-label={`Ir para banner ${indice + 1}`}
                            className={`h-2 rounded-full transition-all ${
                              indice === indiceBannerHero
                                ? 'w-6 bg-gradient-to-r from-[#FF8A3D] to-[#EA580C]'
                                : 'w-2 bg-white/35 hover:bg-white/65'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href="/anunciar"
                  className="relative flex aspect-[16/9] max-h-[260px] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#2E6BB0] bg-gradient-to-br from-[#BDE3FF] via-[#FFE9A8] to-[#FF8A3D] p-6 text-center shadow-lg sm:max-h-[290px]"
                >
                  <span className="absolute right-8 top-6 h-12 w-12 rounded-full bg-[#FFD93D] shadow-[0_0_40px_25px_rgba(255,217,61,0.5)]" />
                  <span className="absolute left-6 top-8 h-3 w-16 rounded-full bg-white/80" />
                  <span className="relative text-sm font-bold text-[#0A2540]">
                    Sua empresa em destaque!
                  </span>
                  <span className="relative mt-1 text-xs text-[#0A2540]">
                    Clique aqui para anunciar no portal
                  </span>
                </Link>
              )}
            </div>
          </div>

          {/* BOTÃO COMPACTO BAIXAR APP BEM NA BORDA INFERIOR ESQUERDA DA HERO */}
          <div className="relative z-20 mt-4 flex w-full justify-start lg:absolute lg:bottom-3 lg:left-6 lg:mt-0 lg:w-auto">
            <InstallAppPrompt />
          </div>
        </div>
      </section>

    {/* --- ACESSO RÁPIDO CATEGORIAS (METÁLICO PRATEADO COM SUBTÍTULOS) --- */}
      <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#B8C2CE] bg-gradient-to-b from-[#FFFFFF] via-[#EEF2F6] to-[#DCE2EA] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_4px_10px_rgba(15,23,42,0.06)] sm:px-6">
          <p className="mb-3 text-center text-xs font-extrabold tracking-[0.12em] text-[#0A2540] uppercase sm:text-sm">
            O que você procura hoje?
          </p>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-7">
            {pilulasCategorias.map((pilula) => (
              <Link
                key={pilula.href}
                href={`${pilula.href}${queryCidade}`}
                className="group flex flex-col items-center justify-center rounded-xl border border-[#9AA5B4] bg-gradient-to-b from-[#FFFFFF] via-[#E9EEF4] to-[#C8D1DC] px-3 py-2.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_5px_rgba(15,23,42,0.1)] transition hover:-translate-y-0.5 hover:border-[#EA580C] hover:from-[#FFFFFF] hover:via-[#F3F6F9] hover:to-[#D5DDE7]"
              >
                <span className="text-xs font-extrabold text-[#0A2540] transition-colors group-hover:text-[#EA580C] sm:text-sm">
                  {pilula.label}
                </span>
                <span className="mt-0.5 line-clamp-2 text-[11px] leading-tight font-medium text-slate-600">
                  {pilula.subtitulo}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 1. DESTAQUES (5 CARDS ROTATIVOS POR CATEGORIA) */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4">
          <h2 className="text-2xl font-bold text-[#0A2540] sm:text-3xl">
            Destaques
          </h2>

          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Clique na foto da categoria desejada e veja todos os anúncios.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {abasDestaque.map((aba) =>
            aba.categoriaBanco === 'Promoções' ? (
              <DestaqueComercioDuplo
                key={aba.rota}
                aba={aba}
                cidadeSelecionada={cidadeSelecionada}
              />
            ) : (
              <DestaqueAbaRotativaCard
                key={aba.rota}
                aba={aba}
                cidadeSelecionada={cidadeSelecionada}
              />
            )
          )}
        </div>
      </section>

      {/* 2. SEÇÃO DIVIDIDA: CONECTA CIDADE NOTÍCIAS (MINAS, BRASIL E MUNDO) + AGENDA LOCAL (4 CARDS VERTICAIS) */}
      <section className="border-y border-[#D7E2F0] bg-white py-9">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* COLUNA ESQUERDA: CARD ESTILO ABA JORNALÍSTICA AZUL CINTILANTE PUXANDO NOTÍCIAS DE CONECTA CIDADE */}
            <div
              onMouseEnter={() => setPausarNoticias(true)}
              onMouseLeave={() => setPausarNoticias(false)}
              className="relative flex flex-col overflow-hidden rounded-2xl border border-[#2E6BB0] bg-gradient-to-br from-[#0A2540] via-[#123F6B] to-[#1E5AA8] p-4 text-white shadow-md lg:col-span-4"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent"
              />

              <div className="relative z-10 mb-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]" />
                  <h2 className="text-xs font-extrabold tracking-[0.14em] text-white uppercase sm:text-sm">
                    Conecta Cidade
                  </h2>
                </div>

                <Link
                  href={`/nova-uniao-informa${queryCidade}`}
                  className="text-xs font-semibold text-[#7DD3FC] transition hover:text-white"
                >
                  Ver todos →
                </Link>
              </div>

              <p className="relative z-10 mb-3 text-[11px] leading-snug text-[#CBDFF3]">
                Informações de Minas Gerais, Brasil e Mundo lidas aqui mesmo no portal, com indicação da fonte.
              </p>

              {loadingNoticiasConecta ? (
                <div className="relative z-10 flex min-h-[164px] items-center justify-center rounded-xl border border-[#D7E2F0] bg-white p-3 text-xs text-slate-500">
                  Carregando notícias...
                </div>
              ) : noticiasRotativasVisiveis.length > 0 ? (
                <div className="relative z-10 grid grid-cols-1 gap-2.5">
                  {noticiasRotativasVisiveis.map((noticia) => {
                    const hrefNoticia = `/nova-uniao-informa?noticia=${encodeURIComponent(
                      noticia.id
                    )}${
                      cidadeSelecionada
                        ? `&cidade=${encodeURIComponent(cidadeSelecionada)}`
                        : ''
                    }`;

                    return (
                      <article
                        key={noticia.id}
                        className="flex min-h-[76px] items-center gap-3 rounded-xl border border-[#D7E2F0] bg-white p-2.5 text-slate-900 shadow-2xs transition hover:border-[#38BDF8]"
                      >
                        <Link
                          href={hrefNoticia}
                          aria-label={`Ler notícia: ${noticia.titulo}`}
                          className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-[#D7E2F0] bg-[#F2F4F7]"
                        >
                          <CardImage
                            src={obterImagemNoticia(
                              noticia as unknown as Record<string, unknown>
                            )}
                            alt={noticia.titulo}
                            sizes="80px"
                            className="object-cover"
                          />
                        </Link>

                        <div className="min-w-0 flex-1">
                          <Link href={hrefNoticia} className="group block">
                            <h3 className="line-clamp-2 text-xs leading-snug font-bold text-[#0A2540] transition group-hover:text-[#EA580C] sm:text-sm">
                              {noticia.titulo}
                            </h3>
                          </Link>

                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {formatarSubtituloNoticia(noticia, cidadeSelecionada)}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="relative z-10 flex min-h-[164px] items-center justify-between gap-3 rounded-xl border border-[#D7E2F0] bg-white p-4 text-slate-900">
                  <p className="text-xs text-slate-600">
                    Nenhuma notícia ativa no momento.
                  </p>
                  <Link
                    href={`/nova-uniao-informa${queryCidade}`}
                    className="shrink-0 text-xs font-semibold text-[#EA580C] hover:text-[#C2410C]"
                  >
                    Ver todos →
                  </Link>
                </div>
              )}

              {noticiasConecta.length > 2 && (
                <div className="relative z-10 mt-2.5 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPausarNoticias(true);
                      setIndiceNoticiaRotativa((atual) =>
                        atual - 2 < 0
                          ? Math.max(0, noticiasConecta.length - 2)
                          : atual - 2
                      );
                    }}
                    aria-label="Notícias anteriores"
                    className="flex h-6 w-6 items-center justify-center rounded-md border border-white/25 bg-white/15 text-xs font-bold text-white transition hover:bg-white/25"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPausarNoticias(true);
                      setIndiceNoticiaRotativa(
                        (atual) => (atual + 2) % noticiasConecta.length
                      );
                    }}
                    aria-label="Próximas notícias"
                    className="flex h-6 w-6 items-center justify-center rounded-md border border-white/25 bg-white/15 text-xs font-bold text-white transition hover:bg-white/25"
                  >
                    ›
                  </button>
                </div>
              )}
            </div>

            {/* AGENDA LOCAL: 4 cards verticais rotativos entre todos os profissionais */}
            <div
              onMouseEnter={() => setPausarProfissionais(true)}
              onMouseLeave={() => setPausarProfissionais(false)}
              className="flex flex-col rounded-2xl border border-[#D7E2F0] bg-[#F2F4F7] p-4 lg:col-span-8"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-xs font-extrabold tracking-[0.14em] text-[#0A2540] uppercase sm:text-sm">
                  Agenda Local
                </h2>

                <div className="flex items-center gap-2">
                  {profissionaisAgenda.length > 4 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPausarProfissionais(true);
                          setIndiceProfissionalRotativo((atual) =>
                            atual - 4 < 0
                              ? Math.max(0, profissionaisAgenda.length - 4)
                              : atual - 4
                          );
                        }}
                        aria-label="Profissionais anteriores"
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-[#D7E2F0] bg-white text-xs font-bold text-[#0A2540] transition hover:border-[#2E6BB0] hover:text-[#EA580C]"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPausarProfissionais(true);
                          setIndiceProfissionalRotativo(
                            (atual) => (atual + 4) % profissionaisAgenda.length
                          );
                        }}
                        aria-label="Próximos profissionais"
                        className="flex h-6 w-6 items-center justify-center rounded-md border border-[#D7E2F0] bg-white text-xs font-bold text-[#0A2540] transition hover:border-[#2E6BB0] hover:text-[#EA580C]"
                      >
                        ›
                      </button>
                    </div>
                  )}

                  <Link
                    href={`/agenda-local${queryCidade}`}
                    className="text-xs font-semibold text-[#EA580C] transition hover:text-[#C2410C]"
                  >
                    Ver todos →
                  </Link>
                </div>
              </div>

              {loadingProfissionais ? (
                <div className="flex min-h-[196px] items-center justify-center rounded-xl border border-[#D7E2F0] bg-white p-3 text-xs text-slate-500">
                  Carregando profissionais...
                </div>
              ) : ateQuatroProfissionais.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {ateQuatroProfissionais.map((profissional) => (
                    <Link
                      key={profissional.id}
                      href={`/agenda-local?profissional=${encodeURIComponent(
                        profissional.id
                      )}${
                        cidadeSelecionada
                          ? `&cidade=${encodeURIComponent(cidadeSelecionada)}`
                          : ''
                      }`}
                      className="group flex flex-col overflow-hidden rounded-xl border border-[#D7E2F0] bg-white transition hover:border-[#2E6BB0]"
                    >
                      <div className="relative h-28 w-full shrink-0 overflow-hidden border-b border-[#D7E2F0]/60 bg-white">
                        <CardImage
                          src={profissional.foto_url || '/images/nova-uniao.jpg'}
                          alt={profissional.nome_completo}
                          sizes="(max-width: 640px) 50vw, 25vw"
                          className="object-contain p-1.5 transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>

                      <div className="flex flex-1 flex-col p-2.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <h3 className="truncate text-xs font-bold text-[#0A2540] transition group-hover:text-[#EA580C]">
                            {profissional.nome_completo}
                          </h3>

                          {possuiSeloIndicado(profissional) && (
                            <span
                              title="Profissional Indicado"
                              aria-label="Profissional Indicado"
                              className="shrink-0 text-xs font-bold text-amber-500"
                            >
                              ★
                            </span>
                          )}
                        </div>

                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-600">
                          {profissional.profissao || profissional.descricao}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex min-h-[196px] items-center justify-between gap-3 rounded-xl border border-dashed border-[#D7E2F0] bg-white p-4">
                  <p className="text-xs text-slate-600">
                    Nenhum profissional ativo encontrado.
                  </p>
                  <Link
                    href="/agenda-local/cadastro"
                    className="shrink-0 text-xs font-semibold text-[#EA580C] hover:text-[#C2410C]"
                  >
                    Cadastrar →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. PATROCINADORES (APENAS QUANDO HOUVER PAGANTES ATIVOS) */}
      {patrocinadores.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-9 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#D7E2F0] bg-white p-4 shadow-2xs sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xs font-extrabold tracking-[0.14em] text-[#0A2540] uppercase sm:text-sm">
                  Patrocinadores
                </h2>
                <p className="text-xs text-slate-500">
                  Marcas e parceiros com plano ativo no portal.
                </p>
              </div>

              <Link
                href="/planos"
                className="text-xs font-semibold text-[#EA580C] transition hover:text-[#C2410C]"
              >
                Seja patrocinador →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {patrocinadores.slice(0, 4).map((patrocinador) => {
                const rota = obterRotaCategoria(patrocinador.categoria);
                const destino = `${rota}?anuncio=${encodeURIComponent(patrocinador.id)}`;
                const img =
                  obterPrimeiraImagem(patrocinador.imagens) || '/images/nova-uniao.jpg';

                return (
                  <Link
                    key={patrocinador.id}
                    href={destino}
                    className="group flex items-center gap-3 rounded-xl border border-[#D7E2F0] bg-[#F2F4F7] p-2.5 transition hover:border-[#2E6BB0] hover:bg-white"
                  >
                    <div className="relative h-12 w-14 shrink-0 overflow-hidden rounded-lg border border-[#D7E2F0] bg-white">
                      <CardImage
                        src={img}
                        alt={patrocinador.nome_loja || patrocinador.titulo}
                        sizes="64px"
                        className="object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#0A2540] group-hover:text-[#EA580C]">
                        {patrocinador.nome_loja || patrocinador.titulo}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {patrocinador.cidade || cidadeSelecionada || 'Região'} • MG
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 4. DICAS (PUXANDO DIRETAMENTE DA ABA INFORMA CIDADE / nova_uniao_informa) */}
      {noticiasParaDicas.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 pt-9 pb-6 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0A2540] sm:text-2xl">
                Dicas
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Conteúdos e oportunidades rápidas para o seu dia a dia.
              </p>
            </div>

            <Link
              href={`/nova-uniao-informa${queryCidade}`}
              className="shrink-0 text-xs font-semibold text-[#EA580C] transition hover:text-[#C2410C]"
            >
              Ver todas →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {noticiasParaDicas.map((noticia, index) => {
              const destino = `/nova-uniao-informa?noticia=${encodeURIComponent(
                noticia.id
              )}${
                cidadeSelecionada
                  ? `&cidade=${encodeURIComponent(cidadeSelecionada)}`
                  : ''
              }`;
              const fotoNoticia = obterImagemNoticia(
                noticia as unknown as Record<string, unknown>
              );

              return (
                <Link key={noticia.id} href={destino} className="group block">
                  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#D7E2F0] bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-[#2E6BB0] hover:shadow-md">
                    <div
                      className={`h-2 w-full ${faixasTopDicas[index % faixasTopDicas.length]}`}
                    />

                    <div className="relative h-28 w-full overflow-hidden bg-[#F2F4F7]">
                      <img
                        src={fotoNoticia}
                        alt={noticia.titulo}
                        loading="lazy"
                        onError={(e) => {
                          const alvo = e.currentTarget;
                          if (
                            !alvo.src.endsWith(
                              '/images/categorias/nova-uniao-informa.png'
                            )
                          ) {
                            alvo.src = '/images/categorias/nova-uniao-informa.png';
                          }
                        }}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3.5">
                      <div>
                        <h3 className="line-clamp-2 text-sm font-bold text-[#0A2540] transition group-hover:text-[#EA580C]">
                          {noticia.titulo}
                        </h3>
                        <p className="mt-1 truncate text-[11px] text-slate-500">
                          {noticia.fonte
                            ? `Fonte: ${noticia.fonte}`
                            : `${noticia.cidade || cidadeSelecionada || 'Região'} • MG`}
                        </p>
                      </div>

                      <span className="mt-3 text-xs font-semibold text-[#EA580C]">
                        Acessar ›
                      </span>
                    </div>
                  </article>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. 3 BLOCOS FINAIS COMPACTOS BEM AFASTADOS DAS DICAS E DO RODAPÉ */}
      <section className="mx-auto max-w-7xl px-3 pt-10 pb-20 sm:px-6 lg:px-8 lg:pt-12 lg:pb-24">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* ANUNCIE GRATUITO */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#D7E2F0] bg-white p-5 shadow-2xs">
            <div>
              <h3 className="text-sm font-extrabold text-[#0A2540] sm:text-base">
                Anuncie gratuito
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Divulgue produtos, serviços, imóveis, veículos ou sua empresa para moradores da sua cidade.
              </p>
            </div>
            <div className="mt-4">
              <Link
                href="/anunciar"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#FF8A3D] via-[#EA580C] to-[#C2410C] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
              >
                <span>Anunciar Grátis</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* QUER VENDER MAIS RÁPIDO? */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#D7E2F0] bg-white p-5 shadow-2xs">
            <div>
              <h3 className="text-sm font-extrabold text-[#0A2540] sm:text-base">
                Quer vender mais rápido?
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Aumente a exposição do seu anúncio e atrair mais clientes.
              </p>
            </div>
            <div className="mt-4">
              <Link
                href="/planos"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2E6BB0] bg-gradient-to-b from-[#1E5AA8] via-[#123F6B] to-[#0A2540] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
              >
                <span>Conhecer planos</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* AGENDA LOCAL */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#D7E2F0] bg-white p-5 shadow-2xs">
            <div>
              <h3 className="text-sm font-extrabold text-[#0A2540] sm:text-base">
                Agenda Local
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Divulgue ou encontre profissionais e empresas.
              </p>
            </div>
            <div className="mt-4">
              <Link
                href="/agenda-local"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7E2F0] bg-gradient-to-b from-white to-[#F2F4F7] px-4 py-2 text-xs font-bold text-[#0A2540] transition hover:border-[#2E6BB0]"
              >
                <span>Abrir Agenda</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function DestaqueAbaRotativaCard({
  aba,
  cidadeSelecionada,
}: {
  aba: AbaDestaque;
  cidadeSelecionada: string;
}) {
  const [anunciosDestaque, setAnunciosDestaque] = useState<Anuncio[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    let componenteAtivo = true;

    const carregarDestaquesDaAba = async () => {
      if (aba.categoriaBanco === 'Direto do Produtor') {
        const hoje = new Date().toISOString().split('T')[0];

        const { data, error } = await supabase
          .from('direto_produtor')
          .select(`
            id,
            produto,
            categoria,
            nome_produtor,
            telefone,
            cidade,
            localidade,
            descricao,
            imagem_url,
            data_inicio,
            data_vencimento,
            ativo,
            status,
            created_at
          `)
          .eq('ativo', true)
          .eq('status', 'Ativo')
          .or(`data_vencimento.is.null,data_vencimento.gte.${hoje}`)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Erro ao carregar destaques Direto do Produtor:', error);
          if (componenteAtivo) {
            setAnunciosDestaque([]);
            setCurrentIndex(0);
          }
          return;
        }

        const filtrados = cidadeSelecionada
          ? (data || []).filter((p) => p.cidade === cidadeSelecionada)
          : data || [];

        const convertidos: Anuncio[] = filtrados.map((produtor) => ({
          id: produtor.id,
          titulo: produtor.produto,
          nome_loja: produtor.nome_produtor,
          preco: null,
          imagens: produtor.imagem_url ? [produtor.imagem_url] : [],
          plano_usado: null,
          categoria: 'Direto do Produtor',
          cidade: produtor.cidade || null,
          telefone: produtor.telefone || null,
          instagram: null,
          destaque: true,
        }));

        if (componenteAtivo) {
          setAnunciosDestaque(convertidos);
          setCurrentIndex(0);
        }
        return;
      }

      const { data, error } = await supabase
        .from('anuncios')
        .select(`
          id,
          titulo,
          nome_loja,
          preco,
          imagens,
          plano_usado,
          categoria,
          cidade,
          telefone,
          instagram,
          destaque
        `)
        .eq('categoria', aba.categoriaBanco)
        .eq('aprovado', true)
        .eq('ativo', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error(`Erro ao carregar destaques de ${aba.nome}:`, error);
        if (componenteAtivo) {
          setAnunciosDestaque([]);
          setCurrentIndex(0);
        }
        return;
      }

      const destacadosFiltrados = ((data || []) as Anuncio[]).filter((anuncio) => {
        const bateCidade = cidadeSelecionada
          ? anuncio.cidade === cidadeSelecionada
          : true;
        return bateCidade && ehAnuncioEmDestaque(anuncio);
      });

      if (componenteAtivo) {
        setAnunciosDestaque(destacadosFiltrados);
        setCurrentIndex(0);
      }
    };

    void carregarDestaquesDaAba();

    return () => {
      componenteAtivo = false;
    };
  }, [aba.categoriaBanco, aba.nome, cidadeSelecionada]);

  useEffect(() => {
    if (anunciosDestaque.length <= 1) {
      return;
    }

    const intervalo = window.setInterval(() => {
      setCurrentIndex((indiceAtual) => (indiceAtual + 1) % anunciosDestaque.length);
    }, 9000);

    return () => {
      window.clearInterval(intervalo);
    };
  }, [anunciosDestaque.length]);

  const anuncioAtual = anunciosDestaque[currentIndex] || null;
  const imagemAtual =
    obterPrimeiraImagem(anuncioAtual?.imagens) || aba.imagemPadrao;
  const tituloAtual = anuncioAtual?.titulo || aba.nome;
  const precoAtual = formatarPreco(anuncioAtual?.preco);
  const hrefDestino = anuncioAtual
    ? `${aba.rota}?anuncio=${encodeURIComponent(anuncioAtual.id)}${
        cidadeSelecionada ? `&cidade=${encodeURIComponent(cidadeSelecionada)}` : ''
      }`
    : cidadeSelecionada
      ? `${aba.rota}?cidade=${encodeURIComponent(cidadeSelecionada)}`
      : aba.rota;

  return (
    <Link
      href={hrefDestino}
      className="group block w-full"
      aria-label={`Destaque em ${aba.nome}: ${tituloAtual}`}
    >
      <article className="flex h-full min-h-[292px] w-full flex-col overflow-hidden rounded-2xl border border-[#D7E2F0] bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
        <div className="relative h-44 w-full shrink-0 overflow-hidden bg-[#F2F4F7]">
          <CardImage
            src={imagemAtual}
            alt={tituloAtual}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />

          <span
            className={`absolute top-2.5 left-2.5 ${aba.gradienteFaixa} rounded-md px-2 py-1 text-[9px] font-bold tracking-wide text-white shadow-xs`}
          >
            {aba.faixa}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-3.5 text-left">
         <h3 className="line-clamp-2 text-sm leading-snug font-bold text-[#0A2540] transition group-hover:text-[#EA580C]">
            {tituloAtual}
          </h3>

          {precoAtual ? (
            <p className="mt-1.5 bg-gradient-to-b from-[#FF8A3D] via-[#EA580C] to-[#C2410C] bg-clip-text text-base font-extrabold text-transparent">
              {precoAtual}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">
              {anuncioAtual ? 'Destaque na região' : 'Ver destaques da categoria'}
            </p>
          )}

          <p className="mt-auto pt-1.5 text-[11px] text-slate-500">
            {anuncioAtual?.cidade || cidadeSelecionada || 'Todas as cidades'} • MG
          </p>
        </div>
      </article>
    </Link>
  );
}

function DestaqueComercioDuplo({
  aba,
  cidadeSelecionada,
}: {
  aba: AbaDestaque;
  cidadeSelecionada: string;
}) {
  const [anuncios, setAnuncios] = useState<Anuncio[]>([]);
  const [indiceRotacao, setIndiceRotacao] = useState(0);

  useEffect(() => {
    let componenteAtivo = true;

    const carregarAnunciosComercio = async () => {
      let query = supabase
        .from('anuncios')
        .select(`
          id,
          titulo,
          nome_loja,
          preco,
          imagens,
          plano_usado,
          categoria,
          cidade,
          telefone,
          instagram,
          destaque
        `)
        .eq('categoria', 'Promoções')
        .eq('aprovado', true)
        .eq('ativo', true)
        .order('created_at', { ascending: false });

      if (cidadeSelecionada) {
        query = query.eq('cidade', cidadeSelecionada);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Erro ao carregar anúncios do Comércio Local:', error);

        if (componenteAtivo) {
          setAnuncios([]);
          setIndiceRotacao(0);
        }

        return;
      }

      if (componenteAtivo) {
        setAnuncios((data || []) as Anuncio[]);
        setIndiceRotacao(0);
      }
    };

    void carregarAnunciosComercio();

    return () => {
      componenteAtivo = false;
    };
  }, [cidadeSelecionada]);

  useEffect(() => {
    if (anuncios.length <= 1) {
      return;
    }

    const intervalo = window.setInterval(() => {
      setIndiceRotacao((atual) => atual + 1);
    }, 9000);

    return () => {
      window.clearInterval(intervalo);
    };
  }, [anuncios.length]);

  // Card 3: prioriza anúncios destacados.
  const ordemComDestaque = [
    ...anuncios.filter((anuncio) => ehAnuncioEmDestaque(anuncio)),
    ...anuncios.filter((anuncio) => !ehAnuncioEmDestaque(anuncio)),
  ];

  // Card 6: prioriza anúncios sem destaque.
  const ordemSemDestaque = [
    ...anuncios.filter((anuncio) => !ehAnuncioEmDestaque(anuncio)),
    ...anuncios.filter((anuncio) => ehAnuncioEmDestaque(anuncio)),
  ];

  const anuncioPrincipal =
    ordemComDestaque.length > 0
      ? ordemComDestaque[indiceRotacao % ordemComDestaque.length]
      : null;

  // Procura o próximo anúncio da segunda ordem que não seja
  // o mesmo anúncio já exibido no card principal.
  let anuncioSecundario: Anuncio | null = null;

  if (ordemSemDestaque.length > 1 && anuncioPrincipal) {
    for (let i = 0; i < ordemSemDestaque.length; i++) {
      const indice =
        (indiceRotacao + i) % ordemSemDestaque.length;

      const candidato = ordemSemDestaque[indice];

      if (candidato.id !== anuncioPrincipal.id) {
        anuncioSecundario = candidato;
        break;
      }
    }
  }

  return (
    <>
      {/* CARD 3: DESTACADOS PRIMEIRO */}
      <DestaqueComercioCardVisual
        aba={aba}
        anuncio={anuncioPrincipal}
        cidadeSelecionada={cidadeSelecionada}
      />

      {/* CARD 6: SEM DESTAQUE PRIMEIRO - SOMENTE CELULAR E TABLET */}
      {anuncioSecundario && (
        <div className="order-last lg:hidden">
          <DestaqueComercioCardVisual
            aba={aba}
            anuncio={anuncioSecundario}
            cidadeSelecionada={cidadeSelecionada}
          />
        </div>
      )}
    </>
  );
}

function DestaqueComercioCardVisual({
  aba,
  anuncio,
  cidadeSelecionada,
}: {
  aba: AbaDestaque;
  anuncio: Anuncio | null;
  cidadeSelecionada: string;
}) {
  const imagemAtual =
    obterPrimeiraImagem(anuncio?.imagens) || aba.imagemPadrao;

  const tituloAtual = anuncio?.titulo || aba.nome;
  const precoAtual = formatarPreco(anuncio?.preco);

  const hrefDestino = anuncio
    ? `${aba.rota}?anuncio=${encodeURIComponent(anuncio.id)}${
        cidadeSelecionada
          ? `&cidade=${encodeURIComponent(cidadeSelecionada)}`
          : ''
      }`
    : cidadeSelecionada
      ? `${aba.rota}?cidade=${encodeURIComponent(cidadeSelecionada)}`
      : aba.rota;

  return (
    <Link
      href={hrefDestino}
      className="group block w-full"
      aria-label={`Comércio Local: ${tituloAtual}`}
    >
      <article className="flex h-full min-h-[292px] w-full flex-col overflow-hidden rounded-2xl border border-[#D7E2F0] bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
        <div className="relative h-44 w-full shrink-0 overflow-hidden bg-[#F2F4F7]">
          <CardImage
            src={imagemAtual}
            alt={tituloAtual}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />

          <span
            className={`absolute top-2.5 left-2.5 ${aba.gradienteFaixa} rounded-md px-2 py-1 text-[9px] font-bold tracking-wide text-white shadow-xs`}
          >
            {aba.faixa}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-3.5 text-left">
          <h3 className="line-clamp-2 text-sm leading-snug font-bold text-[#0A2540] transition group-hover:text-[#EA580C]">
            {tituloAtual}
          </h3>

          {precoAtual ? (
            <p className="mt-1.5 bg-gradient-to-b from-[#FF8A3D] via-[#EA580C] to-[#C2410C] bg-clip-text text-base font-extrabold text-transparent">
              {precoAtual}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">
              {anuncio ? 'Destaque na região' : 'Ver anúncios do comércio local'}
            </p>
          )}

          <p className="mt-auto pt-1.5 text-[11px] text-slate-500">
            {anuncio?.cidade || cidadeSelecionada || 'Todas as cidades'} • MG
          </p>
        </div>
      </article>
    </Link>
  );
}

function CardImage({
  src,
  alt,
  sizes,
  className,
  priority = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const imagemFallback = '/images/nova-uniao.jpg';
  const [imagemExibida, setImagemExibida] = useState(src);

  useEffect(() => {
    setImagemExibida(src);
  }, [src]);

  return (
    <Image
      src={imagemExibida}
      alt={alt}
      fill
      unoptimized
      preload={priority}
      sizes={sizes}
      className={className}
      onError={() => {
        if (imagemExibida !== imagemFallback) {
          setImagemExibida(imagemFallback);
        }
      }}
    />
  );
}