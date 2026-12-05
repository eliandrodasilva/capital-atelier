import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  WalletCards,
  FileText,
  Settings,
  User,
  LogOut,
  Sun,
  Moon,
  Menu,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getResolvedTheme, subscribeTheme, toggleTheme } from '@/lib/theme';
import { clearAuthSession } from '@/lib/auth';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const ROLE_LABELS = {
  OWNER: 'Proprietário',
  EDITOR: 'Editor',
  VIEWER: 'Visualizador',
};

const Sidebar = ({ wallets = [], activeWallet = null, onSelectWallet }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [resolvedTheme, setResolvedTheme] = useState(getResolvedTheme);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => subscribeTheme(setResolvedTheme), []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    const handleChange = (event) => {
      if (event.matches) {
        setMobileOpen(false);
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const isDark = resolvedTheme === 'dark';
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');

  const handleNavigate = (path, closeDrawer = false) => {
    if (closeDrawer) {
      setMobileOpen(false);
    }
    navigate(path);
  };

  const handleLogout = (closeDrawer = false) => {
    if (closeDrawer) {
      setMobileOpen(false);
    }
    clearAuthSession();
    navigate('/login');
  };

  const renderSidebarBody = ({ idPrefix, isMobile = false }) => (
    <>
      <div
        className={`border-sidebar-border flex shrink-0 items-center gap-3 border-b ${
          isMobile ? 'h-14 px-4 pr-12' : 'h-20 px-6'
        }`}
      >
        <BrandLogo className="text-sidebar-foreground size-6 shrink-0" />
        <span className="text-sidebar-foreground truncate text-lg font-semibold tracking-tight">
          Capital Atelier
        </span>
      </div>

      {wallets.length > 0 && (
        <div className="border-sidebar-border shrink-0 border-b px-4 py-3">
          <label
            htmlFor={`${idPrefix}-active-wallet-select`}
            className="text-muted-foreground mb-1.5 block text-xs font-medium"
          >
            Carteira ativa
          </label>
          <Select
            value={activeWallet ? String(activeWallet.id) : ''}
            onValueChange={(value) => onSelectWallet?.(value)}
          >
            <SelectTrigger
              id={`${idPrefix}-active-wallet-select`}
              className="border-sidebar-border"
            >
              <SelectValue placeholder="Selecione uma carteira" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {wallets.map((w) => (
                  <SelectItem key={w.id} value={String(w.id)}>
                    {w.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {activeWallet?.role && (
            <p className="text-muted-foreground mt-1.5 text-xs">
              Papel: {ROLE_LABELS[activeWallet.role] || activeWallet.role}
            </p>
          )}
        </div>
      )}

      <div className="custom-scrollbar flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <nav className="flex flex-col gap-1" aria-label="Navegação principal">
          <NavItem
            icon={<LayoutDashboard />}
            label="Dashboard"
            active={location.pathname === '/'}
            onClick={() => handleNavigate('/', isMobile)}
          />
          <NavItem
            icon={<ArrowLeftRight />}
            label="Transações"
            active={location.pathname === '/transactions'}
            onClick={() => handleNavigate('/transactions', isMobile)}
          />
          <NavItem
            icon={<WalletCards />}
            label="Carteiras"
            active={location.pathname === '/wallets'}
            onClick={() => handleNavigate('/wallets', isMobile)}
          />
          <NavItem
            icon={<FileText />}
            label="Relatórios"
            active={location.pathname === '/reports'}
            onClick={() => handleNavigate('/reports', isMobile)}
          />
        </nav>

        <nav
          className="border-sidebar-border flex flex-col gap-1 border-t pt-4"
          aria-label="Conta e sistema"
        >
          <NavItem
            icon={<User />}
            label="Perfil"
            active={location.pathname.startsWith('/profile')}
            onClick={() => handleNavigate('/profile', isMobile)}
          />
          <NavItem
            icon={<Settings />}
            label="Configurações"
            active={location.pathname === '/settings'}
            onClick={() => handleNavigate('/settings', isMobile)}
          />
        </nav>
      </div>

      <div className="border-sidebar-border shrink-0 border-t p-4">
        <button
          type="button"
          className="hover:bg-sidebar-accent mb-3 flex w-full cursor-pointer items-center rounded-none p-2 text-left"
          onClick={() => handleNavigate('/profile', isMobile)}
        >
          <div className="border-sidebar-border bg-secondary flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-none border">
            <img
              src={`https://api.dicebear.com/7.x/notionists/svg?seed=${usuario.username || 'User'}`}
              alt="Avatar do usuário"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="ml-3 min-w-0 flex-1">
            <p className="text-sidebar-foreground truncate text-sm font-medium">
              {usuario.username || 'Usuário'}
            </p>
            <p className="text-muted-foreground truncate text-xs">
              {usuario.email || 'Sem e-mail'}
            </p>
          </div>
        </button>

        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            className="text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex w-full cursor-pointer items-center rounded-none p-2"
          >
            {isDark ? (
              <Sun className="size-5 shrink-0" />
            ) : (
              <Moon className="size-5 shrink-0" />
            )}
            <span className="ml-3 text-sm font-medium whitespace-nowrap">
              {isDark ? 'Tema claro' : 'Tema escuro'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleLogout(isMobile)}
            className="text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex w-full cursor-pointer items-center rounded-none p-2"
          >
            <LogOut className="size-5 shrink-0" />
            <span className="ml-3 text-sm font-medium whitespace-nowrap">
              Sair
            </span>
          </button>
        </div>
      </div>
    </>
  );

  return (
    <>
      <div className="no-print border-sidebar-border bg-sidebar text-sidebar-foreground sticky top-0 z-30 flex h-14 w-full shrink-0 items-center justify-between gap-3 border-b px-4 sm:px-6 lg:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu de navegação"
            className="cursor-pointer"
          >
            <Menu />
          </Button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex min-w-0 cursor-pointer items-center gap-2.5 text-left"
          >
            <BrandLogo className="text-sidebar-foreground size-5 shrink-0" />
            <span className="text-sidebar-foreground truncate text-base font-semibold tracking-tight">
              Capital Atelier
            </span>
          </button>
        </div>

        <ThemeToggle className="shrink-0" />
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="border-sidebar-border bg-sidebar text-sidebar-foreground p-0"
        >
          <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
          <SheetDescription className="sr-only">
            Navegação principal, seleção de carteira e ações da conta
          </SheetDescription>
          {renderSidebarBody({ idPrefix: 'mobile', isMobile: true })}
        </SheetContent>
      </Sheet>

      <aside className="border-sidebar-border bg-sidebar text-sidebar-foreground sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r lg:flex">
        {renderSidebarBody({ idPrefix: 'desktop', isMobile: false })}
      </aside>
    </>
  );
};

function NavItem({ icon, label, active = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`group flex w-full cursor-pointer items-center rounded-none p-2 text-left ${
        active
          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
          : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
      }`}
    >
      <div
        className={`shrink-0 ${
          active
            ? 'text-sidebar-accent-foreground'
            : 'text-muted-foreground group-hover:text-sidebar-accent-foreground'
        }`}
      >
        {React.cloneElement(icon, { className: 'size-5' })}
      </div>

      <span className="ml-3 overflow-hidden text-sm font-medium whitespace-nowrap">
        {label}
      </span>
    </button>
  );
}

export default Sidebar;
