import { useCallback, useEffect, useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import WalletService from '@/services/WalletService';
import { subscribeWalletEvents } from '@/lib/realtime';
import { getValidToken } from '@/lib/auth';
import { toast } from '@/lib/toast';

const STORAGE_KEY = 'capital-atelier-active-wallet';

const DashboardLayout = () => {
  const token = getValidToken();

  const [wallets, setWallets] = useState([]);
  const [activeWalletId, setActiveWalletId] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? Number(stored) : null;
    } catch {
      return null;
    }
  });
  const [loadingWallets, setLoadingWallets] = useState(true);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [realtimeVersion, setRealtimeVersion] = useState(0);

  const applyWalletsResult = useCallback((list) => {
    setWallets(list);
    setActiveWalletId((currentId) => {
      const exists = list.some((w) => w.id === currentId);
      const nextId = exists ? currentId : (list[0]?.id ?? null);
      try {
        if (nextId !== null) {
          localStorage.setItem(STORAGE_KEY, String(nextId));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        return nextId;
      }
      return nextId;
    });
  }, []);

  const fetchOrCreateWallets = useCallback(async () => {
    const response = await WalletService.getAll();
    let list = response.data || [];

    if (list.length === 0) {
      const created = await WalletService.create({
        name: 'Minha Carteira',
        description: 'Carteira principal do usuário',
      });
      if (created.data) {
        list = [created.data];
      }
    }

    return list;
  }, []);

  const refreshWallets = useCallback(async () => {
    setLoadingWallets(true);
    try {
      const list = await fetchOrCreateWallets();
      applyWalletsResult(list);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          'Não foi possível carregar suas carteiras.'
      );
    } finally {
      setLoadingWallets(false);
    }
  }, [fetchOrCreateWallets, applyWalletsResult]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    fetchOrCreateWallets()
      .then((list) => {
        if (!cancelled) {
          applyWalletsResult(list);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err?.response?.data?.message ||
              'Não foi possível carregar suas carteiras.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingWallets(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, fetchOrCreateWallets, applyWalletsResult]);

  const selectWallet = useCallback((id) => {
    const numericId = Number(id);
    setActiveWalletId(numericId);
    try {
      localStorage.setItem(STORAGE_KEY, String(numericId));
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    const OFFLINE_TOAST_ID = 'offline-status';

    const showOfflineToast = () => {
      toast.info(
        'Modo offline. Exibindo interface em cache. Reconecte para sincronizar dados.',
        { id: OFFLINE_TOAST_ID, duration: Infinity }
      );
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      showOfflineToast();
    }

    const handleOnline = () => {
      toast.dismiss(OFFLINE_TOAST_ID);
      toast.success('Conexão restabelecida.');
    };
    const handleOffline = () => {
      showOfflineToast();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!token || !activeWalletId) return;

    const unsubscribe = subscribeWalletEvents(activeWalletId, {
      onConnected: () => setRealtimeConnected(true),
      onDisconnect: () => setRealtimeConnected(false),
      onEvent: (event) => {
        if (event?.message) {
          toast.success(event.message);
        }
        setRealtimeVersion((v) => v + 1);
      },
    });

    return () => {
      unsubscribe();
      setRealtimeConnected(false);
    };
  }, [token, activeWalletId]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  const activeWallet = wallets.find((w) => w.id === activeWalletId) || null;
  const isOwner = activeWallet?.role === 'OWNER';
  const canEdit =
    activeWallet?.role === 'OWNER' || activeWallet?.role === 'EDITOR';

  const walletOutletContext = {
    wallets,
    activeWallet,
    activeWalletId,
    loadingWallets,
    isOwner,
    canEdit,
    realtimeConnected,
    realtimeVersion,
    selectWallet,
    refreshWallets,
  };

  return (
    <div className="bg-background text-foreground flex min-h-dvh w-full flex-col lg:flex-row">
      <Sidebar
        wallets={wallets}
        activeWallet={activeWallet}
        onSelectWallet={selectWallet}
      />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet context={walletOutletContext} />
      </main>
    </div>
  );
};

export default DashboardLayout;
