import { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { PlusCircle, MinusCircle, Loader2 } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import DashboardService from '@/services/DashboardService';
import TransactionService from '@/services/TransactionService';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import AlertMessage from '@/components/ui/AlertMessage';

const MONTH_NAMES = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

const DashboardPage = () => {
  const navigate = useNavigate();
  const {
    activeWallet,
    loadingWallets,
    walletError,
    canEdit,
    realtimeConnected,
    realtimeVersion,
    lastRealtimeEvent,
  } = useOutletContext();

  const [metrics, setMetrics] = useState({
    balance: 0,
    income: 0,
    expenses: 0,
  });
  const [chartData, setChartData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (loadingWallets || !activeWallet) return;

    let cancelled = false;

    const loadDashboardData = async () => {
      try {
        const [summaryRes, txRes] = await Promise.all([
          DashboardService.getSummary(activeWallet.id),
          TransactionService.list(activeWallet.id, {
            page: 0,
            size: 5,
            sort: 'date,desc',
          }),
        ]);

        if (cancelled) return;
        setError('');

        if (summaryRes.data) {
          const { balance, totalIncome, totalExpense, byMonth, byCategory } =
            summaryRes.data;

          setMetrics({
            balance: balance || 0,
            income: totalIncome || 0,
            expenses: totalExpense || 0,
          });

          if (byMonth && byMonth.length > 0) {
            setChartData(
              byMonth.map((m) => {
                let label;
                if (typeof m.month === 'string' && m.month.includes('-')) {
                  const [yearStr, monthStr] = m.month.split('-');
                  const monthIdx = Number(monthStr) - 1;
                  label = `${MONTH_NAMES[monthIdx] || monthStr}/${yearStr.slice(-2)}`;
                } else {
                  label = `${MONTH_NAMES[(Number(m.month) || 1) - 1]}/${String(m.year ?? '').slice(-2)}`;
                }

                return {
                  name: label,
                  Income: Number(m.income ?? m.totalIncome ?? 0),
                  Expenses: Number(m.expense ?? m.totalExpense ?? 0),
                };
              })
            );
          } else {
            setChartData([]);
          }

          setCategoryData(byCategory || []);
        }

        if (txRes.data && txRes.data.content) {
          setTransactions(
            txRes.data.content.map((t) => ({
              id: t.id,
              description: t.description || t.categoryName || 'Lançamento',
              categoryName: t.categoryName,
              value: t.amount || 0,
              type: t.type === 'INCOME' ? 'income' : 'expense',
              date: t.date ? t.date.split('-').reverse().join('/') : 'Sem data',
            }))
          );
        } else {
          setTransactions([]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              'Erro ao carregar dados do dashboard.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboardData();

    return () => {
      cancelled = true;
    };
  }, [activeWallet, loadingWallets, realtimeVersion]);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(val);
  };

  const formatAxisValue = (val) => {
    const abs = Math.abs(val);
    if (abs >= 1000000) {
      return `${(val / 1000000).toFixed(1).replace('.0', '')}M`;
    }
    if (abs >= 1000) {
      return `${(val / 1000).toFixed(1).replace('.0', '')}k`;
    }
    return String(val);
  };

  if (loadingWallets || (Boolean(activeWallet) && loading)) {
    return (
      <div className="flex h-[60vh] w-full flex-col items-center justify-center gap-4">
        <Loader2 className="text-muted-foreground size-10 animate-spin" />
        <p className="text-muted-foreground text-sm tracking-wide">
          Carregando dados financeiros...
        </p>
      </div>
    );
  }

  const totalByCategory = categoryData.reduce(
    (acc, item) => acc + Number(item.total || 0),
    0
  );
  const latestChartPoint =
    chartData.length > 0 ? chartData[chartData.length - 1] : null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 sm:gap-6">
      <header className="border-border flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Dashboard
            </h1>
            {realtimeConnected && (
              <span className="border-border bg-secondary text-muted-foreground border px-2 py-0.5 text-xs font-medium">
                Tempo real ativo
              </span>
            )}
          </div>
          {activeWallet && (
            <p className="text-muted-foreground mt-1 truncate text-sm">
              Carteira: {activeWallet.name}
            </p>
          )}
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/wallets')}
            className="flex-1 cursor-pointer sm:flex-initial"
          >
            Carteiras
          </Button>
          {canEdit && (
            <Button
              type="button"
              onClick={() =>
                navigate('/transactions', { state: { openNewTx: true } })
              }
              className="flex-1 cursor-pointer sm:flex-initial"
            >
              Nova transação
            </Button>
          )}
        </div>
      </header>

      <AlertMessage message={walletError || error} variant="error" />
      {lastRealtimeEvent?.message && (
        <AlertMessage message={lastRealtimeEvent.message} variant="success" />
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-6">
        <div className="border-border bg-card text-card-foreground relative overflow-hidden rounded-none border p-4 sm:p-6">
          <span className="text-muted-foreground mb-2 block text-sm font-medium sm:mb-3">
            Saldo atual
          </span>
          <h2 className="text-2xl font-semibold tracking-tight tabular-nums xl:text-3xl">
            {formatCurrency(metrics.balance)}
          </h2>
        </div>

        <div className="border-border bg-card text-card-foreground relative overflow-hidden rounded-none border p-4 sm:p-6">
          <span className="text-muted-foreground mb-2 block text-sm font-medium sm:mb-3">
            Total de receitas
          </span>
          <h2 className="text-2xl font-semibold tracking-tight tabular-nums xl:text-3xl">
            {formatCurrency(metrics.income)}
          </h2>
        </div>

        <div className="border-border bg-card text-card-foreground relative overflow-hidden rounded-none border p-4 sm:p-6">
          <span className="text-muted-foreground mb-2 block text-sm font-medium sm:mb-3">
            Total de despesas
          </span>
          <h2 className="text-2xl font-semibold tracking-tight tabular-nums xl:text-3xl">
            {formatCurrency(metrics.expenses)}
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="border-border bg-card text-card-foreground rounded-none border p-4 sm:p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 sm:mb-6">
            <h3 className="text-lg font-medium">Fluxo de caixa mensal</h3>
            {latestChartPoint && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <span className="text-foreground inline-flex items-center gap-1.5 font-medium tabular-nums">
                  <span
                    aria-hidden="true"
                    className="bg-chart-1 inline-block h-0.5 w-3"
                  />
                  Receitas {formatCurrency(latestChartPoint.Income)}
                </span>
                <span className="text-muted-foreground inline-flex items-center gap-1.5 font-medium tabular-nums">
                  <span
                    aria-hidden="true"
                    className="border-chart-3 inline-block h-0 w-3 border-t-2 border-dashed"
                  />
                  Despesas {formatCurrency(latestChartPoint.Expenses)}
                </span>
              </div>
            )}
          </div>
          <div className="h-[240px] w-full sm:h-[300px]">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="var(--border)"
                    strokeOpacity={0.6}
                  />
                  <XAxis
                    dataKey="name"
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    minTickGap={16}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    width={48}
                    tickFormatter={formatAxisValue}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    formatter={(value) => formatCurrency(value)}
                    contentStyle={{
                      backgroundColor: 'var(--card)',
                      borderColor: 'var(--border)',
                      borderRadius: '0px',
                      color: 'var(--foreground)',
                    }}
                    labelStyle={{ color: 'var(--muted-foreground)' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="Income"
                    name="Receitas"
                    stroke="var(--chart-1)"
                    fillOpacity={0.12}
                    fill="var(--chart-1)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="Expenses"
                    name="Despesas"
                    stroke="var(--chart-3)"
                    strokeDasharray="4 4"
                    fillOpacity={0.08}
                    fill="var(--chart-3)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-muted-foreground flex h-full flex-col items-center justify-center text-center text-sm">
                <p>Nenhuma movimentação mensal registrada ainda.</p>
              </div>
            )}
          </div>
        </div>

        <div className="border-border bg-card text-card-foreground rounded-none border p-4 sm:p-6">
          <h3 className="mb-4 text-lg font-medium sm:mb-6">Por categoria</h3>
          {categoryData.length > 0 ? (
            <div className="flex flex-col gap-4">
              {categoryData.map((item) => {
                const amount = Number(item.total || 0);
                const pct =
                  totalByCategory > 0
                    ? Math.round((amount / totalByCategory) * 100)
                    : 0;

                return (
                  <div
                    key={item.categoryId ?? item.categoryName}
                    className="flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate font-medium">
                        {item.categoryName || 'Sem categoria'}
                      </span>
                      <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                        {formatCurrency(amount)} ({pct}%)
                      </span>
                    </div>
                    <Progress value={pct} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-muted-foreground flex min-h-[140px] items-center justify-center text-center text-sm lg:h-[260px]">
              <p>Nenhuma categoria movimentada ainda.</p>
            </div>
          )}
        </div>
      </div>

      <div className="border-border bg-card text-card-foreground rounded-none border p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-6">
          <h3 className="text-lg font-medium">Lançamentos recentes</h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/transactions')}
            className="shrink-0 cursor-pointer"
          >
            Ver todos
          </Button>
        </div>

        {transactions.length > 0 ? (
          <>
            <div className="divide-border divide-y md:hidden">
              {transactions.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    {t.type === 'income' ? (
                      <PlusCircle className="text-foreground mt-0.5 size-4 shrink-0" />
                    ) : (
                      <MinusCircle className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium break-words">
                        {t.description}
                      </p>
                      <div className="text-muted-foreground mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                        <span>{t.categoryName || 'Sem categoria'}</span>
                        <span>{t.date}</span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums ${
                      t.type === 'income'
                        ? 'text-foreground'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {t.type === 'income' ? '+' : '-'} {formatCurrency(t.value)}
                  </span>
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-border bg-secondary text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th scope="col" className="px-4 py-3.5 lg:px-6 lg:py-4">
                      Descrição
                    </th>
                    <th scope="col" className="px-4 py-3.5 lg:px-6 lg:py-4">
                      Categoria
                    </th>
                    <th scope="col" className="px-4 py-3.5 lg:px-6 lg:py-4">
                      Data
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3.5 text-right lg:px-6 lg:py-4"
                    >
                      Valor
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {transactions.map((t) => (
                    <tr key={t.id} className="hover:bg-secondary/60">
                      <td className="px-4 py-3.5 font-medium lg:px-6 lg:py-4">
                        <div className="flex items-center gap-3">
                          {t.type === 'income' ? (
                            <PlusCircle className="text-foreground size-5 shrink-0" />
                          ) : (
                            <MinusCircle className="text-muted-foreground size-5 shrink-0" />
                          )}
                          <span>{t.description}</span>
                        </div>
                      </td>
                      <td className="text-muted-foreground px-4 py-3.5 lg:px-6 lg:py-4">
                        {t.categoryName || 'Sem categoria'}
                      </td>
                      <td className="text-muted-foreground px-4 py-3.5 whitespace-nowrap lg:px-6 lg:py-4">
                        {t.date}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-semibold whitespace-nowrap tabular-nums lg:px-6 lg:py-4 ${
                          t.type === 'income'
                            ? 'text-foreground'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {t.type === 'income' ? '+' : '-'}{' '}
                        {formatCurrency(t.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="text-muted-foreground py-8 text-center text-sm">
            <p>Nenhum lançamento registrado nesta carteira.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
