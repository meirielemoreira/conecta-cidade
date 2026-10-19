'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export type Informativo = {
  id: string;
  categoria: string | null;
  cidade?: string | null;
  titulo: string;
  resumo: string | null;
  descricao: string | null;
  imagem_url: string | null;
  publicar_em: string | null;
  encerrar_publicacao_em: string | null;
  data_inicio: string | null;
  data_vencimento: string | null;
  link_url: string | null;
  texto_botao: string | null;
  ativo: boolean;
  destaque: boolean;
  created_at?: string | null;
  updated_at?: string | null;
};

type InformativoCardProps = {
  informativo: Informativo;
  compacto?: boolean;
};

function formatarData(valor?: string | null): string | null {
  if (!valor) return null;
  const partes = valor.split('T')[0].split('-');
  if (partes.length !== 3) return valor;
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

function linkExterno(link: string): boolean {
  return /^https?:\/\//i.test(link);
}

export default function InformativoCard({ informativo, compacto = false }: InformativoCardProps) {
  const [ampliada, setAmpliada] = useState(false);
  const descricao = informativo.resumo || informativo.descricao || 'Informação importante para os moradores da região.';
  const imagem = informativo.imagem_url || '/images/nova-uniao.jpg';
  const categoria = informativo.categoria?.trim() || 'Comunicado';
  const cidade = informativo.cidade?.trim();
  const textoBotao = informativo.texto_botao?.trim() || 'Saiba mais';
  const dataInicio = formatarData(informativo.data_inicio);
  const dataFinal = formatarData(informativo.data_vencimento);
  const dataPublicacao = formatarData(informativo.publicar_em || informativo.created_at);

  useEffect(() => {
    if (!ampliada) return;
    const fechar = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAmpliada(false);
    };
    window.addEventListener('keydown', fechar);
    return () => window.removeEventListener('keydown', fechar);
  }, [ampliada]);

  const conteudoBotao = informativo.link_url ? (
    linkExterno(informativo.link_url) ? (
      <a href={informativo.link_url} target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-700"
        style={{ color: '#ffffff' }}>
        {textoBotao}
      </a>
    ) : (
      <Link href={informativo.link_url}
        className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-700"
        style={{ color: '#ffffff' }}>
        {textoBotao}
      </Link>
    )
  ) : null;

  return (
    <>
      <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:shadow-lg">
        <div className="relative bg-slate-100">
          <button type="button" onClick={() => setAmpliada(true)}
            aria-label={`Ampliar imagem: ${informativo.titulo}`}
            className="block w-full cursor-zoom-in" title="Clique para ampliar a imagem">
            <img src={imagem} alt={informativo.titulo} loading="lazy"
              onError={(event) => {
                const elemento = event.currentTarget;
                if (!elemento.src.endsWith('/images/nova-uniao.jpg')) elemento.src = '/images/nova-uniao.jpg';
              }}
              className={`h-44 w-full object-contain sm:h-48 ${compacto ? 'lg:h-44' : 'lg:h-52'}`} />
          </button>
          <div className="absolute left-2 top-2 flex flex-wrap gap-1 pointer-events-none">
            <span className="rounded-md bg-yellow-400 px-2 py-1 text-[10px] font-extrabold uppercase text-slate-950 shadow-sm">
              {cidade || categoria}
            </span>
            {informativo.destaque && (
              <span className="rounded-md bg-amber-500 px-2 py-1 text-[10px] font-extrabold uppercase text-slate-950">Destaque</span>
            )}
          </div>
        </div>
        <div className="flex flex-1 flex-col p-3">
          {dataPublicacao && <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Publicado em {dataPublicacao}</p>}
          <h3 className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-slate-900">{informativo.titulo}</h3>
          {cidade && (
            <p className="mt-2 flex items-center gap-1 rounded-lg bg-orange-50 px-2 py-1.5 text-xs font-extrabold text-orange-800">
              <span aria-hidden="true">📍</span><span>{cidade} - MG</span>
            </p>
          )}
          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">{descricao}</p>
          {(dataInicio || dataFinal) && (
            <div className="mt-3 rounded-lg bg-slate-50 px-2 py-2 text-xs text-slate-600">
              <strong className="text-slate-800">Data:</strong> {dataInicio || 'A definir'}
              {dataFinal && dataFinal !== dataInicio ? ` até ${dataFinal}` : ''}
            </div>
          )}
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
            <button type="button" onClick={() => setAmpliada(true)}
              className="rounded-lg border border-orange-300 bg-orange-50 px-2.5 py-2 text-xs font-bold text-orange-800 transition hover:bg-orange-100">
              Ampliar imagem
            </button>
            {conteudoBotao}
          </div>
        </div>
      </article>
      {ampliada && (
        <div role="dialog" aria-modal="true" aria-label={`Imagem ampliada: ${informativo.titulo}`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setAmpliada(false)}>
          <button type="button" onClick={() => setAmpliada(false)}
            aria-label="Fechar imagem ampliada"
            className="absolute right-4 top-4 rounded-full bg-white px-4 py-2 text-lg font-bold text-slate-900">✕ Fechar</button>
          <img src={imagem} alt={informativo.titulo}
            className="max-h-[88vh] max-w-full object-contain" onClick={(event) => event.stopPropagation()} />
        </div>
      )}
    </>
  );
}
