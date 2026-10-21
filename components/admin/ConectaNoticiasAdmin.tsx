'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { supabase } from '../../lib/supabase';

type Noticia = {
  id: string;
  titulo: string;
  cidade: string;
  resumo: string | null;
  fonte: string | null;
  link_original: string;
  imagem_url: string | null;
  ativo: boolean;
  data_inicio: string | null;
  data_fim: string | null;
  created_at: string;
};

type Formulario = {
  titulo: string;
  cidade: string;
  resumo: string;
  fonte: string;
  link_original: string;
  imagem_url: string;
  ativo: boolean;
  data_inicio: string;
  data_fim: string;
};

const VAZIO: Formulario = {
  titulo: '', cidade: '', resumo: '', fonte: '', link_original: '',
  imagem_url: '', ativo: true, data_inicio: '', data_fim: '',
};

const CIDADES_RESERVA = [
  'Barão de Cocais', 'Bom Jesus do Amparo', 'Caeté', 'Itabira',
  'Jaboticatubas', 'Nova União', 'Sabará', 'Santa Bárbara',
  'São Gonçalo do Rio Abaixo', 'Taquaraçu de Minas',
];

function dataLocal(valor: string | null) {
  if (!valor) return '';
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString().slice(0, 16);
}

function dataISO(valor: string) {
  return valor ? new Date(valor).toISOString() : null;
}

function urlHttp(valor: string) {
  try {
    const url = new URL(valor);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function status(noticia: Noticia) {
  if (!noticia.ativo) return 'Inativa';
  const agora = Date.now();
  if (noticia.data_inicio && new Date(noticia.data_inicio).getTime() > agora) return 'Agendada';
  if (noticia.data_fim && new Date(noticia.data_fim).getTime() < agora) return 'Vencida';
  return 'Publicada';
}

const BUCKET = 'imagens-anuncios';
const PASTA = 'conecta-noticias';
const MAX_IMAGEM = 8 * 1024 * 1024;
const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const CHAVE_RASCUNHO = 'conecta-cidade:noticias:rascunho:v1';

function chaveRascunho(id: string | null) {
  return `${CHAVE_RASCUNHO}:${id ?? 'nova'}`;
}

function lerRascunho(id: string | null): Formulario | null {
  try {
    const texto = window.localStorage.getItem(chaveRascunho(id));
    if (!texto) return null;
    const dados: unknown = JSON.parse(texto);
    if (!dados || typeof dados !== 'object') return null;
    const objeto = dados as Record<string, unknown>;
    if (!Object.keys(VAZIO).every(chave => typeof objeto[chave] === typeof VAZIO[chave as keyof Formulario])) return null;
    return { ...VAZIO, ...objeto } as Formulario;
  } catch {
    return null;
  }
}

function gravarRascunho(id: string | null, dados: Formulario) {
  try {
    window.localStorage.setItem(chaveRascunho(id), JSON.stringify(dados));
    return true;
  } catch {
    return false;
  }
}

function limparRascunho(id: string | null) {
  try { window.localStorage.removeItem(chaveRascunho(id)); } catch { /* armazenamento indisponível */ }
}

function caminhoImagem(url: string) {
  const prefixo = `/storage/v1/object/public/${BUCKET}/`;
  const indice = url.indexOf(prefixo);
  if (indice < 0) return null;
  try {
    const caminho = decodeURIComponent(url.slice(indice + prefixo.length).split(/[?#]/)[0]);
    const partes = caminho.split('/');
    if (partes.length !== 3 || !/^[0-9a-f-]{36}$/i.test(partes[0]) ||
      partes[1] !== PASTA || !partes[2] || partes.some(p => p === '.' || p === '..')) return null;
    return caminho;
  } catch {
    return null;
  }
}

function ImagemNoticia({ src, alt, previa = false }: { src: string | null; alt: string; previa?: boolean }) {
  const [falhou, setFalhou] = useState(false);
  useEffect(() => { setFalhou(false); }, [src]);
  if (!src || falhou) return (
    <div role="img" aria-label="Imagem padrão do Conecta Cidade" className={`${previa ? 'mt-3 h-36 max-w-full' : 'aspect-video w-full'} flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-blue-950 via-blue-800 to-sky-500 px-4 text-center text-white`}>
      <span className="text-lg font-black tracking-wide">CONECTA CIDADE</span>
      <span className="mt-1 text-xs font-bold uppercase tracking-widest text-orange-300">Notícias da região</span>
    </div>
  );
  return <img src={src} alt={alt} loading="lazy" onError={() => setFalhou(true)} className={previa ? 'mt-3 h-36 max-w-full rounded-xl object-contain' : 'aspect-video w-full bg-slate-100 object-contain'} />;
}

export default function ConectaNoticiasAdmin() {
  const [noticias, setNoticias] = useState<Noticia[]>([]);
  const [cidades, setCidades] = useState<string[]>(CIDADES_RESERVA);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [idEdicao, setIdEdicao] = useState<string | null>(null);
  const [form, setForm] = useState<Formulario>({ ...VAZIO });
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [avisoRascunho, setAvisoRascunho] = useState('');
  const [confirmandoSucesso, setConfirmandoSucesso] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    const { data, error } = await supabase.from('noticias_cidades')
      .select('*').order('created_at', { ascending: false });
    if (error) setErro(`Não foi possível carregar as notícias: ${error.message}`);
    else setNoticias((data ?? []) as Noticia[]);
    setCarregando(false);
  }, []);

  useEffect(() => { void carregar(); }, [carregar]);

  useEffect(() => {
    let montado = true;
    const carregarCidades = async () => {
      const { data, error } = await supabase.from('cidades')
        .select('nome').eq('ativa', true).order('nome', { ascending: true });
      if (!montado) return;
      if (error) {
        console.warn('Não foi possível carregar as cidades. Usando lista de reserva:', error.message);
        return;
      }
      setCidades((data ?? []).map(item => item.nome).filter((nome): nome is string => typeof nome === 'string' && nome.length > 0));
    };
    void carregarCidades();
    return () => { montado = false; };
  }, []);

  const fechar = () => {
    setFormularioAberto(false);
    setIdEdicao(null);
    setForm({ ...VAZIO });
    setArquivo(null);
    setAvisoRascunho('');
  };

  const cancelar = () => {
    if (salvando || confirmandoSucesso) return;
    const temAlteracoes = Object.keys(VAZIO).some(chave => form[chave as keyof Formulario] !== VAZIO[chave as keyof Formulario]);
    if (temAlteracoes || arquivo) {
      if (!window.confirm('Deseja sair da edição? O texto ficará disponível como rascunho neste navegador.')) return;
    }
    fechar();
  };

  const novo = () => {
    setErro(''); setMensagem(''); fechar();
    const rascunho = lerRascunho(null);
    if (rascunho) {
      setForm(rascunho);
      setAvisoRascunho('Rascunho anterior recuperado automaticamente.');
    }
    setFormularioAberto(true);
  };

  const editar = (noticia: Noticia) => {
    setErro(''); setMensagem(''); setArquivo(null);
    setIdEdicao(noticia.id);
    const rascunho = lerRascunho(noticia.id);
    setForm(rascunho ?? {
      titulo: noticia.titulo, cidade: noticia.cidade,
      resumo: noticia.resumo ?? '', fonte: noticia.fonte ?? '',
      link_original: noticia.link_original, imagem_url: noticia.imagem_url ?? '',
      ativo: noticia.ativo, data_inicio: dataLocal(noticia.data_inicio),
      data_fim: dataLocal(noticia.data_fim),
    });
    setAvisoRascunho(rascunho ? 'Rascunho desta notícia recuperado automaticamente.' : '');
    setFormularioAberto(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const campo = (chave: keyof Formulario, valor: string | boolean) => {
    const proximo = { ...form, [chave]: valor };
    setForm(proximo);
    setAvisoRascunho(gravarRascunho(idEdicao, proximo)
      ? 'Rascunho guardado automaticamente neste navegador.'
      : 'O navegador não permitiu guardar o rascunho. Evite sair desta página antes de salvar.');
  };

  const selecionarImagem = (event: ChangeEvent<HTMLInputElement>) => {
    const selecionado = event.target.files?.[0];
    if (!selecionado) return;
    if (!TIPOS_IMAGEM.includes(selecionado.type)) {
      setErro('Escolha uma imagem JPG, PNG, WEBP ou GIF.');
      event.target.value = ''; return;
    }
    if (selecionado.size > MAX_IMAGEM) {
      setErro('A imagem deve ter no máximo 8 MB.');
      event.target.value = ''; return;
    }
    setErro(''); setArquivo(selecionado);
  };

  const enviarImagem = async (imagem: File) => {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('Sessão expirada. Entre novamente no Admin.');
    const extensao = imagem.name.split('.').pop()?.toLowerCase() || 'jpg';
    const caminho = `${user.id}/${PASTA}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extensao}`;
    const { error } = await supabase.storage.from(BUCKET).upload(caminho, imagem, {
      cacheControl: '3600', upsert: false,
    });
    if (error) throw error;
    return supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
  };

  const removerImagemPropria = async (url: string) => {
    const caminho = caminhoImagem(url);
    if (!caminho) return;
    const { error } = await supabase.storage.from(BUCKET).remove([caminho]);
    if (error) console.warn('Não foi possível remover imagem antiga:', error);
  };

  const salvar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (salvando) return;
    setErro(''); setMensagem('');
    if (!form.titulo.trim() || !form.cidade || !form.link_original.trim()) {
      setErro('Preencha título, cidade e link original.'); return;
    }
    if (!urlHttp(form.link_original.trim())) {
      setErro('O link original deve começar com https:// ou http://.'); return;
    }
    if (form.imagem_url.trim() && !urlHttp(form.imagem_url.trim())) {
      setErro('A URL da imagem deve começar com https:// ou http://.'); return;
    }
    const inicio = dataISO(form.data_inicio);
    const fim = dataISO(form.data_fim);
    if (inicio && fim && new Date(fim) <= new Date(inicio)) {
      setErro('A data final deve ser posterior à data inicial.'); return;
    }
    setSalvando(true);
    let novaImagem = '';
    let salvo = false;
    try {
      if (arquivo) novaImagem = await enviarImagem(arquivo);
      const payload = {
        titulo: form.titulo.trim(), cidade: form.cidade,
        resumo: form.resumo.trim() || null, fonte: form.fonte.trim() || null,
        link_original: form.link_original.trim(),
        imagem_url: novaImagem || form.imagem_url.trim() || null,
        ativo: form.ativo, data_inicio: inicio, data_fim: fim,
        updated_at: new Date().toISOString(),
      };
      const resultado = idEdicao
        ? await supabase.from('noticias_cidades').update(payload).eq('id', idEdicao)
        : await supabase.from('noticias_cidades').insert(payload);
      if (resultado.error) throw resultado.error;
      salvo = true;
      if (idEdicao && novaImagem && form.imagem_url) await removerImagemPropria(form.imagem_url);
      limparRascunho(idEdicao);
      setConfirmandoSucesso(true);
      setMensagem(idEdicao ? 'Notícia atualizada com sucesso. Retornando à lista em 3 segundos...' : 'Notícia cadastrada com sucesso. Retornando à lista em 3 segundos...');
      await carregar();
      await new Promise(resolve => setTimeout(resolve, 3000));
      fechar();
    } catch (e) {
      if (novaImagem && !salvo) await removerImagemPropria(novaImagem);
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar a notícia.');
    } finally {
      setConfirmandoSucesso(false);
      setSalvando(false);
    }
  };

  const alternarAtivo = async (noticia: Noticia) => {
    if (ocupado) return;
    setErro(''); setMensagem(''); setOcupado(noticia.id);
    const { error } = await supabase.from('noticias_cidades')
      .update({ ativo: !noticia.ativo, updated_at: new Date().toISOString() })
      .eq('id', noticia.id);
    if (error) setErro(`Não foi possível alterar a notícia: ${error.message}`);
    else { await carregar(); setMensagem(noticia.ativo ? 'Notícia desativada.' : 'Notícia ativada.'); }
    setOcupado(null);
  };

  const excluir = async (noticia: Noticia) => {
    if (ocupado || !window.confirm(`Excluir definitivamente a notícia "${noticia.titulo}"?`)) return;
    setErro(''); setMensagem(''); setOcupado(noticia.id);
    const { error } = await supabase.from('noticias_cidades').delete().eq('id', noticia.id);
    if (error) setErro(`Não foi possível excluir: ${error.message}`);
    else {
      if (noticia.imagem_url) await removerImagemPropria(noticia.imagem_url);
      await carregar(); setMensagem('Notícia excluída com sucesso.');
    }
    setOcupado(null);
  };

  const inputClass = 'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900';
  const labelClass = 'mb-2 block text-sm font-semibold text-slate-700';

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Conecta Notícias</h2>
            <p className="mt-2 text-sm text-slate-600">
              Notícias das cidades com link para a publicação original. A página pública mostra as notícias válidas em um carrossel.
            </p>
          </div>
          {!formularioAberto && (
            <button type="button" onClick={novo}
              className="rounded-xl bg-orange-600 px-5 py-3 font-semibold text-white hover:bg-orange-700">
              + Nova notícia
            </button>
          )}
        </div>
        {erro && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{erro}</p>}
        {mensagem && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{mensagem}</p>}
      </div>

      {formularioAberto && (
        <form onSubmit={salvar} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-xl font-bold text-slate-900">{idEdicao ? 'Editar notícia' : 'Cadastrar notícia'}</h3>
          <p className="text-sm text-slate-600">Os campos de texto são guardados neste navegador enquanto você preenche. Arquivos de imagem precisam ser selecionados novamente após atualizar a página.</p>
          {avisoRascunho && <p role="status" className="rounded-xl bg-blue-50 p-3 text-sm text-blue-800">{avisoRascunho}</p>}
          <div>
            <label className={labelClass}>Título da notícia *</label>
            <input className={inputClass} required maxLength={180} value={form.titulo}
              onChange={e => campo('titulo', e.target.value)} placeholder="Ex.: Prefeitura abre inscrições para cursos" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={labelClass}>Cidade *</label>
              <select className={inputClass} required value={form.cidade} onChange={e => campo('cidade', e.target.value)}>
                <option value="">Selecione a cidade</option>
                {[...new Set([...cidades, ...(form.cidade ? [form.cidade] : [])])].sort((a, b) => a.localeCompare(b, 'pt-BR')).map(cidade => <option key={cidade} value={cidade}>{cidade}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Fonte da notícia</label>
              <input className={inputClass} maxLength={120} value={form.fonte}
                onChange={e => campo('fonte', e.target.value)} placeholder="Ex.: Prefeitura de Caeté" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Link da publicação original *</label>
            <input type="url" className={inputClass} required value={form.link_original}
              onChange={e => campo('link_original', e.target.value)} placeholder="https://..." />
            <p className="mt-1 text-xs text-slate-500">O visitante abrirá este endereço para ler a notícia completa.</p>
          </div>
          <div>
            <label className={labelClass}>Resumo curto</label>
            <textarea className={inputClass} rows={3} maxLength={350} value={form.resumo}
              onChange={e => campo('resumo', e.target.value)} placeholder="Breve explicação para o card (opcional)" />
          </div>
          <div>
            <label className={labelClass}>URL da imagem (opcional)</label>
            <input type="url" className={inputClass} value={form.imagem_url}
              onChange={e => campo('imagem_url', e.target.value)} placeholder="https://.../imagem.jpg" />
            <p className="mt-1 text-xs text-slate-500">Use o endereço direto de uma imagem, não o link da página da notícia.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label className={labelClass}>Ou envie uma imagem do computador (opcional)</label>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={selecionarImagem} className="block w-full text-sm text-slate-700" />
            <p className="mt-2 text-xs text-slate-500">JPG, PNG, WEBP ou GIF, até 8 MB. O arquivo enviado tem prioridade sobre a URL.</p>
            {arquivo && <p className="mt-2 text-sm font-medium text-slate-700">Selecionada: {arquivo.name}</p>}
            {!arquivo && form.imagem_url && (
              <ImagemNoticia src={form.imagem_url} alt="Prévia da notícia" previa />
            )}
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={labelClass}>Início da exibição</label>
              <input type="datetime-local" className={inputClass} value={form.data_inicio}
                onChange={e => campo('data_inicio', e.target.value)} />
            </div>
            <div>
              <label className={labelClass}>Fim da exibição</label>
              <input type="datetime-local" className={inputClass} value={form.data_fim}
                onChange={e => campo('data_fim', e.target.value)} />
            </div>
          </div>
          <label className="flex items-center gap-3 text-sm font-semibold text-slate-700">
            <input type="checkbox" checked={form.ativo} onChange={e => campo('ativo', e.target.checked)}
              className="h-5 w-5 accent-orange-600" /> Notícia ativa
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={salvando}
              className="rounded-xl bg-orange-600 px-6 py-3 font-semibold text-white disabled:opacity-50">
              {salvando ? 'Salvando...' : 'Salvar notícia'}
            </button>
            <button type="button" disabled={salvando || confirmandoSucesso} onClick={cancelar}
              className="rounded-xl border border-slate-300 px-6 py-3 font-semibold text-slate-700 disabled:opacity-50">
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-5 text-lg font-bold text-slate-900">Notícias cadastradas</h3>
        {carregando && <p className="text-sm text-slate-500">Carregando notícias...</p>}
        {!carregando && noticias.length === 0 && <p className="text-sm text-slate-500">Nenhuma notícia cadastrada ainda.</p>}
        {!carregando && noticias.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {noticias.map(noticia => (
              <article key={noticia.id} className="overflow-hidden rounded-2xl border border-slate-200">
                <ImagemNoticia src={noticia.imagem_url} alt={noticia.titulo} />
                <div className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                    <span className="text-blue-700">{noticia.cidade}</span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">{status(noticia)}</span>
                  </div>
                  <h4 className="font-bold text-slate-900">{noticia.titulo}</h4>
                  {noticia.resumo && <p className="line-clamp-3 text-sm text-slate-600">{noticia.resumo}</p>}
                  {noticia.fonte && <p className="text-xs text-slate-500">Fonte: {noticia.fonte}</p>}
                  <a href={noticia.link_original} target="_blank" rel="noopener noreferrer"
                    className="inline-block text-sm font-semibold text-blue-700 underline">Ver publicação original</a>
                  <p className="text-xs text-slate-500">
                    Início: {noticia.data_inicio ? new Date(noticia.data_inicio).toLocaleString('pt-BR') : 'Imediato'}
                    <br />Fim: {noticia.data_fim ? new Date(noticia.data_fim).toLocaleString('pt-BR') : 'Sem limite'}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" disabled={!!ocupado || salvando || confirmandoSucesso} onClick={() => editar(noticia)}
                      className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Editar</button>
                    <button type="button" disabled={!!ocupado || salvando || confirmandoSucesso} onClick={() => void alternarAtivo(noticia)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50">
                      {noticia.ativo ? 'Desativar' : 'Ativar'}
                    </button>
                    <button type="button" disabled={!!ocupado || salvando || confirmandoSucesso} onClick={() => void excluir(noticia)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">
                      {ocupado === noticia.id ? 'Aguarde...' : 'Excluir'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
