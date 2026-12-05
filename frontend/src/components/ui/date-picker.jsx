import { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

const MONTH_LABELS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const WEEKDAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function parseIsoDate(iso) {
  if (!iso || typeof iso !== 'string') return null;
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  return new Date(year, month - 1, day);
}

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(iso) {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

function buildCalendarDays(year, month) {
  const firstDayOfMonth = new Date(year, month, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells = [];

  for (let i = startWeekday - 1; i >= 0; i -= 1) {
    const date = new Date(year, month - 1, daysInPrevMonth - i);
    cells.push({ date, iso: toIsoDate(date), currentMonth: false });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    cells.push({ date, iso: toIsoDate(date), currentMonth: true });
  }

  const remaining = cells.length % 7 === 0 ? 0 : 7 - (cells.length % 7);
  for (let day = 1; day <= remaining; day += 1) {
    const date = new Date(year, month + 1, day);
    cells.push({ date, iso: toIsoDate(date), currentMonth: false });
  }

  return cells;
}

function DatePicker({
  id,
  value = '',
  onChange,
  placeholder = 'dd/mm/aaaa',
  allowClear = true,
  disabled = false,
  className,
}) {
  const [open, setOpen] = useState(false);
  const initialDate = parseIsoDate(value) || new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const todayIso = toIsoDate(new Date());
  const displayValue = formatDisplayDate(value);
  const days = buildCalendarDays(viewYear, viewMonth);

  const handleOpenChange = (nextOpen) => {
    if (nextOpen) {
      const base = parseIsoDate(value) || new Date();
      setViewYear(base.getFullYear());
      setViewMonth(base.getMonth());
    }
    setOpen(nextOpen);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDate = (iso) => {
    onChange?.(iso);
    setOpen(false);
  };

  const handleSelectToday = () => {
    onChange?.(todayIso);
    setOpen(false);
  };

  const handleClear = () => {
    onChange?.('');
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          className={cn(
            'border-input bg-background text-foreground focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-none border px-2.5 text-sm outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
            !displayValue && 'text-muted-foreground',
            className
          )}
        >
          <span className="truncate tabular-nums">
            {displayValue || placeholder}
          </span>
          <Calendar className="text-muted-foreground size-4 shrink-0" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[min(calc(100vw-2rem),17.5rem)] p-3"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            onClick={handlePrevMonth}
            aria-label="Mês anterior"
            className="cursor-pointer"
          >
            <ChevronLeft />
          </Button>

          <span className="text-sm font-medium">
            {MONTH_LABELS[viewMonth]} {viewYear}
          </span>

          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            onClick={handleNextMonth}
            aria-label="Próximo mês"
            className="cursor-pointer"
          >
            <ChevronRight />
          </Button>
        </div>

        <div className="mb-1 grid grid-cols-7 gap-1">
          {WEEKDAY_LABELS.map((dayLabel) => (
            <span
              key={dayLabel}
              className="text-muted-foreground flex h-7 items-center justify-center text-xs font-medium"
            >
              {dayLabel}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {days.map((cell) => {
            const isSelected = cell.iso === value;
            const isToday = cell.iso === todayIso;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => handleSelectDate(cell.iso)}
                aria-pressed={isSelected}
                aria-label={formatDisplayDate(cell.iso)}
                className={cn(
                  'focus-visible:ring-ring/50 flex h-8 w-full cursor-pointer items-center justify-center rounded-none text-xs tabular-nums outline-none focus-visible:ring-2',
                  isSelected
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : isToday
                      ? 'border-foreground text-foreground hover:bg-accent border font-medium'
                      : cell.currentMonth
                        ? 'text-foreground hover:bg-accent hover:text-accent-foreground'
                        : 'text-muted-foreground/50 hover:bg-accent hover:text-muted-foreground'
                )}
              >
                {cell.date.getDate()}
              </button>
            );
          })}
        </div>

        <div className="border-border mt-3 flex items-center justify-between gap-2 border-t pt-2.5">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={handleSelectToday}
            className="cursor-pointer"
          >
            Hoje
          </Button>

          {allowClear && value && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={handleClear}
              className="text-muted-foreground cursor-pointer"
            >
              Limpar
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { DatePicker };
