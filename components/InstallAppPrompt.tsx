
'use client';

import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
}

export default function InstallAppPrompt() {
  const [visivel, setVisivel] = useState(false);
  const [eventoInstalacao, setEventoInstalacao] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [mostrarInstrucaoIOS, setMostrarInstrucaoIOS] = useState(false);
  const [mostrarInstrucaoAndroid, setMostrarInstrucaoAndroid] = useState(false);

  useEffect(() => {
    const navegador = window.navigator as Navigator & {
      standalone?: boolean;
    };

    const jaEstaInstalado =
      window.matchMedia('(display-mode: standalone)').matches ||
      navegador.standalone === true;

    if (jaEstaInstalado) {
      setVisivel(false);
      return;
    }

    setVisivel(true);

    const ios = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    setIsIOS(ios);

    const aoPoderInstalar = (event: Event) => {
      event.preventDefault();
      const evento = event as BeforeInstallPromptEvent;
      setEventoInstalacao(evento);
      setMostrarInstrucaoAndroid(false);
      setVisivel(true);
    };

    const aoInstalar = () => {
      setEventoInstalacao(null);
      setMostrarInstrucaoAndroid(false);
      setMostrarInstrucaoIOS(false);
      setVisivel(false);
    };

    window.addEventListener('beforeinstallprompt', aoPoderInstalar);
    window.addEventListener('appinstalled', aoInstalar);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then(() => {
          console.log('Service Worker do Conecta Cidade registrado.');
        })
        .catch((error) => {
          console.error('Erro ao registrar Service Worker:', error);
        });
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', aoPoderInstalar);
      window.removeEventListener('appinstalled', aoInstalar);
    };
  }, []);

  const instalarAplicativo = async () => {
    if (eventoInstalacao) {
      await eventoInstalacao.prompt();
      const escolha = await eventoInstalacao.userChoice;
      setEventoInstalacao(null);

      if (escolha.outcome === 'accepted') {
        setVisivel(false);
      }
      return;
    }

    if (isIOS) {
      setMostrarInstrucaoIOS((prev) => !prev);
      setMostrarInstrucaoAndroid(false);
      return;
    }

    setMostrarInstrucaoAndroid((prev) => !prev);
    setMostrarInstrucaoIOS(false);
  };

  if (!visivel) {
    return null;
  }

return (
    <div className="flex flex-col items-start">
      <button
        type="button"
        onClick={instalarAplicativo}
        className="inline-flex items-center gap-2.5 rounded-full border border-white/30 bg-[#0A2540]/80 py-1.5 pr-4 pl-2 text-left text-white shadow-lg backdrop-blur-md transition hover:border-[#FF8A3D] hover:bg-[#0A2540]"
      >
        <img
          src="/conecta-cidade-app.webp"
          alt="Conecta Cidade"
          className="h-7 w-7 shrink-0 rounded-full object-cover shadow-xs"
        />
        <span className="flex flex-col items-start leading-tight">
          <strong className="text-xs font-extrabold tracking-wide sm:text-sm">
            BAIXE O APP!
          </strong>
          <small className="text-[10px] font-normal text-white/90">
            Fique por dentro das notícias, eventos e oportunidades da sua região.
          </small>
        </span>
      </button>

      {mostrarInstrucaoAndroid && (
        <div className="relative mt-2 max-w-xs rounded-xl border border-white/25 bg-[#0A2540]/95 p-3 pr-7 text-left text-[11px] leading-relaxed text-[#CBDFF3] shadow-lg">
          <button
            type="button"
            onClick={() => setMostrarInstrucaoAndroid(false)}
            aria-label="Fechar instrução"
            className="absolute top-1.5 right-2 text-xs font-bold text-white/70 hover:text-white"
          >
            ×
          </button>
          No Chrome, toque no menu <strong className="text-white">⋮</strong> e escolha{' '}
          <strong className="text-white">Instalar aplicativo</strong> ou{' '}
          <strong className="text-white">Adicionar à tela inicial</strong>.
        </div>
      )}

      {mostrarInstrucaoIOS && (
        <div className="relative mt-2 max-w-xs rounded-xl border border-white/25 bg-[#0A2540]/95 p-3 pr-7 text-left text-[11px] leading-relaxed text-[#CBDFF3] shadow-lg">
          <button
            type="button"
            onClick={() => setMostrarInstrucaoIOS(false)}
            aria-label="Fechar instrução"
            className="absolute top-1.5 right-2 text-xs font-bold text-white/70 hover:text-white"
          >
            ×
          </button>
          No iPhone, toque em <strong className="text-white">Compartilhar</strong> no Safari e
          depois em <strong className="text-white">Adicionar à Tela de Início</strong>.
        </div>
      )}
    </div>
  );
}