
'use client';

import Link from 'next/link';
import { useState } from 'react';
import { usePathname } from 'next/navigation';

const menuItems = [
  {
    label: 'Início',
    href: '/',
  },
  {
    label: 'Morar & Construir',
    href: '/morar-construir',
  },
  {
    label: 'Motores & Rodas',
    href: '/motores-rodas',
  },
  {
    label: 'Comércio Local',
    href: '/promocoes',
  },
  {
    label: 'Direto do Produtor',
    href: '/direto-do-produtor',
  },
  {
    label: 'Onde é o Rolê?',
    href: '/onde-role',
  },
  {
    label: 'Informa Cidade',
    href: '/nova-uniao-informa',
  },
  {
    label: 'Agenda Local',
    href: '/agenda-local',
  },
  {
    label: 'Planos',
    href: '/planos',
  },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === '/';

  const fecharMenu = () => {
    setMenuOpen(false);
  };

  return (
    <header
  className={`sticky top-0 z-50 border-b transition-all ${
    isHome
      ? 'border-[#AEB7C2] bg-gradient-to-b from-[#FFFFFF] via-[#E8ECF0] to-[#CFD6DF] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_4px_12px_rgba(15,23,42,0.08)]'
      : 'border-gray-200 bg-white shadow-sm'
  }`}
>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between min-h-20 gap-3">
          {/* LOGO */}
          <Link
            href="/"
            onClick={fecharMenu}
            className="flex items-center gap-3 shrink-0"
            aria-label="Ir para a página inicial"
          >
            <img
              src="/conecta-cidade-app.webp"
              alt="Conecta Cidade"
              className="w-11 h-11 md:w-12 md:h-12 rounded-2xl object-cover shadow-md"
            />

            <div>
              <p className="text-xl md:text-2xl font-bold text-slate-900 leading-tight">
                Conecta Cidade
              </p>

              <p className="text-xs text-slate-500">
                A cidade, conectada.
              </p>
            </div>
          </Link>

          {/* MENU DESKTOP - SOMENTE FORA DA HOME */}
          {!isHome && (
            <nav
              className="hidden xl:flex items-center justify-center gap-4"
              aria-label="Navegação principal"
            >
              {menuItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-sm text-slate-700 hover:text-[#FF6B00] font-medium transition whitespace-nowrap"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          )}

          {/* AÇÕES DESKTOP */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {isHome && (
              <Link
                href="/planos"
                className="inline-flex items-center justify-center border border-[#FF6B00] text-[#FF6B00] hover:bg-orange-50 px-4 py-3 rounded-xl font-semibold transition whitespace-nowrap"
              >
                Destaque seu Negócio
              </Link>
            )}

            <Link
              href="/minha-conta"
              className="inline-flex items-center justify-center border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-4 py-3 rounded-xl font-semibold transition whitespace-nowrap"
            >
              Minha Conta
            </Link>

            <Link
              href="/anunciar"
              className="inline-flex items-center justify-center bg-[#FF6B00] hover:bg-[#FF7F11] text-white px-4 py-3 rounded-xl font-semibold transition shadow-md whitespace-nowrap"
            >
              + Anunciar Grátis
            </Link>
          </div>

          {/* BOTÃO MOBILE / TABLET */}
          <button
            type="button"
            onClick={() => setMenuOpen((aberto) => !aberto)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            className="xl:hidden w-11 h-11 rounded-xl border border-slate-200 text-slate-800 flex items-center justify-center text-2xl hover:bg-slate-50 transition shrink-0"
          >
            {menuOpen ? '×' : '☰'}
          </button>
        </div>
      </div>

      {/* MENU MOBILE E TABLET */}
      {menuOpen && (
        <div className="xl:hidden bg-white border-t border-gray-200 shadow-lg">
          <nav
            className="max-w-7xl mx-auto px-6 py-6 flex flex-col gap-1"
            aria-label="Navegação móvel"
          >
            {/* CATEGORIAS SOMENTE FORA DA HOME */}
            {!isHome &&
              menuItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={fecharMenu}
                  className="text-slate-700 hover:text-[#FF6B00] hover:bg-orange-50 font-medium px-4 py-3 rounded-xl transition"
                >
                  {item.label}
                </Link>
              ))}

            {/* DESTAQUE SEU NEGÓCIO NA HOME */}
            {isHome && (
              <Link
                href="/planos"
                onClick={fecharMenu}
                className="border border-[#FF6B00] text-[#FF6B00] hover:bg-orange-50 py-3.5 px-5 rounded-xl text-center font-semibold transition mt-3"
              >
                Destaque seu Negócio
              </Link>
            )}

            {/* MINHA CONTA NO MENU MOBILE/TABLET */}
            <Link
              href="/minha-conta"
              onClick={fecharMenu}
              className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 py-3.5 px-5 rounded-xl text-center font-semibold transition mt-3"
            >
              Minha Conta
            </Link>

            {/* ANUNCIAR NO MOBILE */}
            <Link
              href="/anunciar"
              onClick={fecharMenu}
              className="bg-[#FF6B00] hover:bg-[#FF7F11] text-white py-4 px-5 rounded-xl text-center font-semibold transition mt-2"
            >
              + Anunciar Grátis
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
