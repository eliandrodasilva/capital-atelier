import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Pencil,
  Trash2,
  PlusCircle,
  MinusCircle,
  Loader2,
  Plus,
  Sparkles,
} from 'lucide-react';
import TransactionService from '@/services/TransactionService';
import CategoryService from '@/services/CategoryService';
import AiService from '@/services/AiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import AlertMessage from '@/components/ui/AlertMessage';

const MONOCHROME_COLORS = [
  { label: 'Preto', value: '#171717' },
  { label: 'Cinza escuro', value: '#404040' },
  { label: 'Cinza médio', value: '#737373' },
  { label: 'Cinza claro', value: '#A3A3A3' },
];

function getTodayIso() {
  return new Date().toISOString().split('T')[0];
}

const TransactionsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { activeWallet, loadingWallets, canEdit, realtimeVersion } =
    useOutletContext();

  const [activeTab, setActiveTab] = useState('transactions');
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [pageInfo, setPageInfo] = useState({
    page: 0,
    totalPages: 0,
    totalElements: 0,
  });

  const [filters, setFilters] = useState({
    type: '',
    categoryId: '',
    startDate: '',
    endDate: '',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [txDialogOpen, setTxDialogOpen] = useState(() =>
    Boolean(location.state?.openNewTx)
  );
  const [editingTxId, setEditingTxId] = useState(null);
  const [txForm, setTxForm] = useState({
    type: 'EXPENSE',
    amount: '',
    description: '',
    date: getTodayIso(),
    categoryId: '',
  });
  const [txDialogError, setTxDialogError] = useState('');
  const [txDialogSuccess, setTxDialogSuccess] = useState('');
  const [savingTx, setSavingTx] = useState(false);
  const [suggestingCategory, setSuggestingCategory] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (location.state?.openNewTx) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    type: 'EXPENSE',
    color: '#171717',
  });
  const [savingCategory, setSavingCategory] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const res = await CategoryService.list();
      setCategories(res.data || []);
    } catch {
      setCategories([]);
    }
  }, []);

  const loadTransactions = useCallback(
    async (page = 0) => {
      if (!activeWallet) {
        setTransactions([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const params = {
          page,
          size: 10,
          sort: 'date,desc',
        };
        if (filters.type) params.type = filters.type;
        if (filters.categoryId) params.categoryId = Number(filters.categoryId);
        if (filters.startDate) params.startDate = filters.startDate;
        if (filters.endDate) params.endDate = filters.endDate;

        const res = await TransactionService.list(activeWallet.id, params);
        const data = res.data || {};
        setTransactions(data.content || []);
        setPageInfo({
          page: data.number ?? page,
          totalPages: data.totalPages ?? 0,
          totalElements: data.totalElements ?? 0,
        });
      } catch (err) {
        setError(
          err?.response?.data?.message ||
            'Não foi possível carregar as transações.'
        );
      } finally {
        setLoading(false);
      }
    },
    [activeWallet, filters]
  );

  useEffect(() => {
    let cancelled = false;
    CategoryService.list()
      .then((res) => {
        if (!cancelled) {
          setCategories(res.data || []);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (loadingWallets || !activeWallet) return;

    let cancelled = false;
    const params = {
      page: 0,
      size: 10,
      sort: 'date,desc',
    };
    if (filters.type) params.type = filters.type;
    if (filters.categoryId) params.categoryId = Number(filters.categoryId);
    if (filters.startDate) params.startDate = filters.startDate;
    if (filters.endDate) params.endDate = filters.endDate;

    TransactionService.list(activeWallet.id, params)
      .then((res) => {
        if (cancelled) return;
        const data = res.data || {};
        setError('');
        setTransactions(data.content || []);
        setPageInfo({
          page: data.number ?? 0,
          totalPages: data.totalPages ?? 0,
          totalElements: data.totalElements ?? 0,
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              'Não foi possível carregar as transações.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loadingWallets, activeWallet, filters, realtimeVersion]);

  const formatCurrency = (val) =>
    new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(val || 0);

  const resetTxForm = () => {
    setEditingTxId(null);
    setTxDialogError('');
    setTxDialogSuccess('');
    setTxForm({
      type: 'EXPENSE',
      amount: '',
      description: '',
      date: getTodayIso(),
      categoryId: '',
    });
    setTxDialogOpen(false);
  };

  const handleOpenCreateTx = () => {
    setEditingTxId(null);
    setTxDialogError('');
    setTxDialogSuccess('');
    setTxForm({
      type: 'EXPENSE',
      amount: '',
      description: '',
      date: getTodayIso(),
      categoryId: '',
    });
    setTxDialogOpen(true);
  };

  const handleOpenEditTx = (tx) => {
    setTxDialogError('');
    setTxDialogSuccess('');
    setEditingTxId(tx.id);
    setTxForm({
      type: tx.type,
      amount: String(tx.amount),
      description: tx.description || '',
      date: tx.date || getTodayIso(),
      categoryId: tx.categoryId ? String(tx.categoryId) : '',
    });
    setTxDialogOpen(true);
  };

  const handleTxDialogChange = (open) => {
    if (!open && !savingTx) {
      resetTxForm();
      return;
    }
    setTxDialogOpen(open);
  };

  const handleSuggestCategory = async () => {
    if (!activeWallet) return;
    setTxDialogError('');
    setTxDialogSuccess('');

    if (!txForm.description.trim()) {
      setTxDialogError('Digite uma descrição antes de pedir sugestão da IA.');
      return;
    }

    setSuggestingCategory(true);
    try {
      const res = await AiService.suggestCategory(activeWallet.id, {
        description: txForm.description.trim(),
        type: txForm.type,
      });
      if (res.data?.categoryId) {
        setTxForm((prev) => ({
          ...prev,
          categoryId: String(res.data.categoryId),
        }));
        setTxDialogSuccess(
          `Categoria sugerida pela IA: ${res.data.categoryName}. ${res.data.reason || ''}`
        );
      }
    } catch (err) {
      setTxDialogError(
        err?.response?.data?.message ||
          'Não foi possível sugerir a categoria com IA.'
      );
    } finally {
      setSuggestingCategory(false);
    }
  };

  const handleSubmitTx = async (e) => {
    e.preventDefault();
    if (!activeWallet) return;

    setTxDialogError('');
    setTxDialogSuccess('');
    setError('');
    setSuccess('');

    const parsedAmount = Number(txForm.amount);
    if (!parsedAmount || parsedAmount < 0.01) {
      setTxDialogError('Informe um valor maior que zero.');
      return;
    }
    if (!txForm.date) {
      setTxDialogError('Informe a data da transação.');
      return;
    }

    setSavingTx(true);
    try {
      const payload = {
        type: txForm.type,
        amount: parsedAmount,
        description: txForm.description.trim() || null,
        date: txForm.date,
        categoryId: txForm.categoryId ? Number(txForm.categoryId) : null,
      };

      if (editingTxId) {
        await TransactionService.update(activeWallet.id, editingTxId, payload);
        setSuccess('Transação atualizada com sucesso.');
      } else {
        await TransactionService.create(activeWallet.id, payload);
        setSuccess('Transação criada com sucesso.');
      }

      resetTxForm();
      await loadTransactions(pageInfo.page);
    } catch (err) {
      setTxDialogError(
        err?.response?.data?.message || 'Não foi possível salvar a transação.'
      );
    } finally {
      setSavingTx(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;

    setError('');
    setSuccess('');
    setDeleting(true);
    try {
      if (confirmDelete.type === 'transaction' && activeWallet) {
        await TransactionService.delete(activeWallet.id, confirmDelete.item.id);
        setSuccess('Transação excluída com sucesso.');
        setConfirmDelete(null);
        await loadTransactions(pageInfo.page);
      } else if (confirmDelete.type === 'category') {
        await CategoryService.delete(confirmDelete.item.id);
        setSuccess('Categoria excluída com sucesso.');
        setConfirmDelete(null);
        await loadCategories();
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          (confirmDelete.type === 'transaction'
            ? 'Não foi possível excluir a transação.'
            : 'Não foi possível excluir a categoria (ela pode estar em uso).')
      );
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCategoryForm({
      name: '',
      type: 'EXPENSE',
      color: '#171717',
    });
  };

  const handleEditCategory = (cat) => {
    setError('');
    setSuccess('');
    setEditingCategoryId(cat.id);
    setCategoryForm({
      name: cat.name,
      type: cat.type,
      color: cat.color || '#171717',
    });
  };

  const handleSubmitCategory = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedName = categoryForm.name.trim();
    if (trimmedName.length < 3 || trimmedName.length > 80) {
      setError('O nome da categoria deve ter entre 3 e 80 caracteres.');
      return;
    }

    setSavingCategory(true);
    try {
      const payload = {
        name: trimmedName,
        type: categoryForm.type,
        color: categoryForm.color,
      };

      if (editingCategoryId) {
        await CategoryService.update(editingCategoryId, payload);
        setSuccess('Categoria atualizada com sucesso.');
      } else {
        await CategoryService.create(payload);
        setSuccess('Categoria criada com sucesso.');
      }

      resetCategoryForm();
      await loadCategories();
    } catch (err) {
      setError(
        err?.response?.data?.message || 'Não foi possível salvar a categoria.'
      );
    } finally {
      setSavingCategory(false);
    }
  };

  const filteredCategoriesForTxForm = categories.filter(
    (c) => c.type === txForm.type
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 sm:gap-6">
      <header className="border-border flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Transações
          </h1>
          {activeWallet && (
            <p className="text-muted-foreground mt-1 truncate text-sm">
              Carteira: {activeWallet.name}
            </p>
          )}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Button
            type="button"
            variant={activeTab === 'transactions' ? 'default' : 'outline'}
            onClick={() => setActiveTab('transactions')}
            className="flex-1 cursor-pointer sm:flex-initial"
          >
            Lançamentos
          </Button>
          <Button
            type="button"
            variant={activeTab === 'categories' ? 'default' : 'outline'}
            onClick={() => setActiveTab('categories')}
            className="flex-1 cursor-pointer sm:flex-initial"
          >
            Categorias
          </Button>
          {activeTab === 'transactions' && canEdit && (
            <Button
              type="button"
              onClick={handleOpenCreateTx}
              className="w-full cursor-pointer sm:w-auto"
            >
              <Plus data-icon="inline-start" />
              Nova transação
            </Button>
          )}
        </div>
      </header>

      <AlertMessage message={error} variant="error" />
      <AlertMessage message={success} variant="success" />

      {activeTab === 'transactions' ? (
        <>
          <section className="border-border bg-card text-card-foreground rounded-none border p-4 sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="filter-type" className="text-muted-foreground">
                  Tipo
                </Label>
                <Select
                  value={filters.type || '__ALL__'}
                  onValueChange={(value) =>
                    setFilters({
                      ...filters,
                      type: value === '__ALL__' ? '' : value,
                    })
                  }
                >
                  <SelectTrigger id="filter-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="__ALL__">Todos</SelectItem>
                      <SelectItem value="INCOME">Receitas</SelectItem>
                      <SelectItem value="EXPENSE">Despesas</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="filter-category"
                  className="text-muted-foreground"
                >
                  Categoria
                </Label>
                <Select
                  value={filters.categoryId || '__ALL__'}
                  onValueChange={(value) =>
                    setFilters({
                      ...filters,
                      categoryId: value === '__ALL__' ? '' : value,
                    })
                  }
                >
                  <SelectTrigger id="filter-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="__ALL__">Todas</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={String(cat.id)}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="filter-start" className="text-muted-foreground">
                  Data inicial
                </Label>
                <DatePicker
                  id="filter-start"
                  value={filters.startDate}
                  onChange={(startDate) =>
                    setFilters({ ...filters, startDate })
                  }
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="filter-end" className="text-muted-foreground">
                  Data final
                </Label>
                <DatePicker
                  id="filter-end"
                  value={filters.endDate}
                  onChange={(endDate) => setFilters({ ...filters, endDate })}
                />
              </div>

              <div className="flex items-end sm:col-span-2 lg:col-span-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setFilters({
                      type: '',
                      categoryId: '',
                      startDate: '',
                      endDate: '',
                    })
                  }
                  className="w-full cursor-pointer"
                >
                  Limpar filtros
                </Button>
              </div>
            </div>
          </section>

          <section className="border-border bg-card text-card-foreground rounded-none border p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-medium">
                Lançamentos ({pageInfo.totalElements})
              </h2>
              {!canEdit && (
                <span className="text-muted-foreground text-xs">
                  Somente leitura
                </span>
              )}
            </div>

            {loading || loadingWallets ? (
              <div className="flex h-40 items-center justify-center">
                <Loader2 className="text-muted-foreground size-8 animate-spin" />
              </div>
            ) : transactions.length > 0 ? (
              <>
                <div className="divide-border divide-y md:hidden">
                  {transactions.map((t) => {
                    const isIncome = t.type === 'INCOME';
                    const formattedDate = t.date
                      ? t.date.split('-').reverse().join('/')
                      : '—';

                    return (
                      <div
                        key={t.id}
                        className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-2.5">
                            {isIncome ? (
                              <PlusCircle className="text-foreground mt-0.5 size-4 shrink-0" />
                            ) : (
                              <MinusCircle className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                            )}
                            <p className="text-sm font-medium break-words">
                              {t.description || t.categoryName || 'Lançamento'}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums ${
                              isIncome
                                ? 'text-foreground'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {isIncome ? '+' : '-'} {formatCurrency(t.amount)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pl-6">
                          <div className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                            <span>{t.categoryName || 'Sem categoria'}</span>
                            <span>{formattedDate}</span>
                            {t.createdByName && <span>{t.createdByName}</span>}
                          </div>

                          {canEdit && (
                            <div className="flex shrink-0 items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => handleOpenEditTx(t)}
                                aria-label="Editar transação"
                              >
                                <Pencil />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'transaction',
                                    item: t,
                                  })
                                }
                                aria-label="Excluir transação"
                              >
                                <Trash2 />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="border-border bg-secondary text-muted-foreground border-b text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Descrição</th>
                        <th className="px-4 py-3">Categoria</th>
                        <th className="px-4 py-3">Responsável</th>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3 text-right">Valor</th>
                        {canEdit && (
                          <th className="px-4 py-3 text-right">Ações</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-border divide-y">
                      {transactions.map((t) => {
                        const isIncome = t.type === 'INCOME';
                        return (
                          <tr key={t.id} className="hover:bg-secondary/60">
                            <td className="px-4 py-3 font-medium">
                              <div className="flex items-center gap-2.5">
                                {isIncome ? (
                                  <PlusCircle className="text-foreground size-4 shrink-0" />
                                ) : (
                                  <MinusCircle className="text-muted-foreground size-4 shrink-0" />
                                )}
                                <span>
                                  {t.description ||
                                    t.categoryName ||
                                    'Lançamento'}
                                </span>
                              </div>
                            </td>
                            <td className="text-muted-foreground px-4 py-3">
                              {t.categoryName || 'Sem categoria'}
                            </td>
                            <td className="text-muted-foreground px-4 py-3">
                              {t.createdByName || '—'}
                            </td>
                            <td className="text-muted-foreground px-4 py-3 whitespace-nowrap">
                              {t.date
                                ? t.date.split('-').reverse().join('/')
                                : '—'}
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-semibold whitespace-nowrap tabular-nums ${
                                isIncome
                                  ? 'text-foreground'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {isIncome ? '+' : '-'} {formatCurrency(t.amount)}
                            </td>
                            {canEdit && (
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() => handleOpenEditTx(t)}
                                    aria-label="Editar transação"
                                  >
                                    <Pencil />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    onClick={() =>
                                      setConfirmDelete({
                                        type: 'transaction',
                                        item: t,
                                      })
                                    }
                                    aria-label="Excluir transação"
                                  >
                                    <Trash2 />
                                  </Button>
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {pageInfo.totalPages > 1 && (
                  <div className="border-border mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                    <span className="text-muted-foreground text-xs">
                      Página {pageInfo.page + 1} de {pageInfo.totalPages}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pageInfo.page <= 0}
                        onClick={() => loadTransactions(pageInfo.page - 1)}
                      >
                        Anterior
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pageInfo.page + 1 >= pageInfo.totalPages}
                        onClick={() => loadTransactions(pageInfo.page + 1)}
                      >
                        Próxima
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-muted-foreground py-10 text-center text-sm">
                Nenhuma transação encontrada para os filtros selecionados.
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <section className="border-border bg-card text-card-foreground rounded-none border p-4 sm:p-6">
            <h2 className="mb-4 text-lg font-medium">
              {editingCategoryId ? 'Editar categoria' : 'Nova categoria'}
            </h2>

            <form
              onSubmit={handleSubmitCategory}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor="cat-name" className="text-muted-foreground">
                  Nome
                </Label>
                <Input
                  id="cat-name"
                  type="text"
                  minLength={3}
                  maxLength={80}
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, name: e.target.value })
                  }
                  placeholder="Ex.: Alimentação"
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="cat-type" className="text-muted-foreground">
                  Tipo
                </Label>
                <Select
                  value={categoryForm.type}
                  onValueChange={(value) =>
                    setCategoryForm({ ...categoryForm, type: value })
                  }
                >
                  <SelectTrigger id="cat-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="EXPENSE">Despesa</SelectItem>
                      <SelectItem value="INCOME">Receita</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="cat-color" className="text-muted-foreground">
                  Tom
                </Label>
                <Select
                  value={categoryForm.color}
                  onValueChange={(value) =>
                    setCategoryForm({ ...categoryForm, color: value })
                  }
                >
                  <SelectTrigger id="cat-color">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {MONOCHROME_COLORS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          <span className="inline-flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="border-border inline-block size-3 shrink-0 border"
                              style={{ backgroundColor: c.value }}
                            />
                            {c.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 pt-2">
                {editingCategoryId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetCategoryForm}
                    className="flex-1 cursor-pointer"
                  >
                    Cancelar
                  </Button>
                )}
                <Button
                  type="submit"
                  disabled={savingCategory}
                  className="flex-1 cursor-pointer"
                >
                  {savingCategory
                    ? 'Salvando...'
                    : editingCategoryId
                      ? 'Atualizar'
                      : 'Criar categoria'}
                </Button>
              </div>
            </form>
          </section>

          <section className="border-border bg-card text-card-foreground rounded-none border p-4 sm:p-6 lg:col-span-2">
            <h2 className="mb-4 text-lg font-medium">
              Categorias cadastradas ({categories.length})
            </h2>

            {categories.length > 0 ? (
              <div className="divide-border divide-y">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span
                        className="border-border size-3 shrink-0 border"
                        style={{ backgroundColor: cat.color || '#171717' }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {cat.name}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {cat.type === 'INCOME' ? 'Receita' : 'Despesa'}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleEditCategory(cat)}
                        aria-label="Editar categoria"
                      >
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() =>
                          setConfirmDelete({ type: 'category', item: cat })
                        }
                        aria-label="Excluir categoria"
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground py-8 text-center text-sm">
                Nenhuma categoria cadastrada ainda.
              </p>
            )}
          </section>
        </div>
      )}

      {canEdit && (
        <Dialog open={txDialogOpen} onOpenChange={handleTxDialogChange}>
          <DialogContent
            showCloseButton={!savingTx}
            className="w-[min(calc(100vw-2rem),32rem)]"
          >
            <DialogHeader>
              <DialogTitle>
                {editingTxId ? 'Editar transação' : 'Nova transação'}
              </DialogTitle>
              <DialogDescription className="sr-only">
                {editingTxId
                  ? 'Atualize os dados do lançamento selecionado.'
                  : 'Preencha os dados para registrar um novo lançamento.'}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmitTx} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="tx-type" className="text-muted-foreground">
                    Tipo
                  </Label>
                  <Select
                    value={txForm.type}
                    onValueChange={(value) =>
                      setTxForm({
                        ...txForm,
                        type: value,
                        categoryId: '',
                      })
                    }
                  >
                    <SelectTrigger id="tx-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="EXPENSE">Despesa</SelectItem>
                        <SelectItem value="INCOME">Receita</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="tx-amount" className="text-muted-foreground">
                    Valor (R$)
                  </Label>
                  <Input
                    id="tx-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={txForm.amount}
                    onChange={(e) =>
                      setTxForm({ ...txForm, amount: e.target.value })
                    }
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="tx-date" className="text-muted-foreground">
                    Data
                  </Label>
                  <DatePicker
                    id="tx-date"
                    value={txForm.date}
                    onChange={(date) => setTxForm({ ...txForm, date })}
                    allowClear={false}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="tx-category"
                    className="text-muted-foreground"
                  >
                    Categoria
                  </Label>
                  <Select
                    value={txForm.categoryId || '__NONE__'}
                    onValueChange={(value) =>
                      setTxForm({
                        ...txForm,
                        categoryId: value === '__NONE__' ? '' : value,
                      })
                    }
                  >
                    <SelectTrigger id="tx-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="__NONE__">Sem categoria</SelectItem>
                        {filteredCategoriesForTxForm.map((cat) => (
                          <SelectItem key={cat.id} value={String(cat.id)}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-2 sm:col-span-2">
                  <Label
                    htmlFor="tx-description"
                    className="text-muted-foreground"
                  >
                    Descrição
                  </Label>
                  <Input
                    id="tx-description"
                    type="text"
                    value={txForm.description}
                    onChange={(e) =>
                      setTxForm({ ...txForm, description: e.target.value })
                    }
                    placeholder="Ex.: Supermercado"
                  />
                </div>
              </div>

              <AlertMessage message={txDialogError} variant="error" />
              <AlertMessage message={txDialogSuccess} variant="success" />

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={suggestingCategory || !txForm.description.trim()}
                  onClick={handleSuggestCategory}
                  className="sm:mr-auto"
                >
                  <Sparkles data-icon="inline-start" />
                  {suggestingCategory ? 'Sugerindo...' : 'Sugerir categoria'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingTx}
                  onClick={resetTxForm}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={savingTx}>
                  {savingTx
                    ? 'Salvando...'
                    : editingTxId
                      ? 'Salvar'
                      : 'Adicionar'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      <Dialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setConfirmDelete(null);
          }
        }}
      >
        <DialogContent showCloseButton={!deleting}>
          <DialogHeader>
            <DialogTitle>
              {confirmDelete?.type === 'transaction'
                ? 'Excluir transação'
                : 'Excluir categoria'}
            </DialogTitle>
            <DialogDescription>
              {confirmDelete?.type === 'transaction'
                ? `O lançamento "${confirmDelete.item.description || confirmDelete.item.categoryName || 'Lançamento'}" (${formatCurrency(confirmDelete.item.amount)}) será excluído permanentemente.`
                : confirmDelete?.type === 'category'
                  ? `A categoria "${confirmDelete.item.name}" será excluída permanentemente.`
                  : ''}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setConfirmDelete(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={handleConfirmDelete}
            >
              {deleting ? 'Excluindo...' : 'Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TransactionsPage;
