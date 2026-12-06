import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { SortDirection } from '@/types/common';
import { cn } from '@/utils/cn';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { LoadingState } from './LoadingState';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  sortField?: string;
  align?: 'left' | 'right' | 'center';
  widthClass?: string;
  /** Keeps the column visible while a wide table scrolls. */
  pinRight?: boolean;
  render: (row: T) => ReactNode;
}

export interface PaginationMeta {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  sortField?: string;
  sortDirection?: SortDirection;
  onSortChange?: (field: string, direction: SortDirection) => void;
  pagination?: PaginationMeta;
  onRowClick?: (row: T) => void;
  compact?: boolean;
  /** Tighter horizontal padding for tables with many columns. */
  dense?: boolean;
  /** Tailwind min-width for wide tables, which then scroll horizontally. */
  minWidthClass?: string;
  /** When given, small screens show this list item per row instead of the table. */
  renderMobileItem?: (row: T) => ReactNode;
  className?: string;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'Không có dữ liệu phù hợp',
  emptyDescription = 'Hãy thử điều chỉnh từ khóa tìm kiếm hoặc bộ lọc.',
  emptyAction,
  sortField,
  sortDirection = 'asc',
  onSortChange,
  pagination,
  onRowClick,
  compact = false,
  dense = false,
  minWidthClass = 'min-w-[640px]',
  renderMobileItem,
  className,
}: DataTableProps<T>) {
  if (loading) {
    return <LoadingState variant="table" rows={compact ? 4 : 6} className={className} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} className={className} />;
  }

  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        className={className}
      />
    );
  }

  const handleSortClick = (column: DataTableColumn<T>) => {
    if (!column.sortable || !onSortChange) return;
    const field = column.sortField ?? column.key;
    const nextDirection: SortDirection =
      sortField === field && sortDirection === 'asc' ? 'desc' : 'asc';
    onSortChange(field, nextDirection);
  };

  const renderSortIcon = (column: DataTableColumn<T>) => {
    const field = column.sortField ?? column.key;
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-45" aria-hidden="true" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#4F46E5]" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#4F46E5]" aria-hidden="true" />
    );
  };

  const startIndex = pagination ? pagination.page * pagination.size + 1 : 1;
  const endIndex = pagination
    ? Math.min((pagination.page + 1) * pagination.size, pagination.totalElements)
    : data.length;

  return (
    <div className={cn('w-full overflow-hidden', className)}>
      {renderMobileItem && (
        <ul className="divide-y divide-[#E6E9F0] border-t border-[#E6E9F0] md:hidden">
          {data.map((row) => (
            <li key={rowKey(row)}>{renderMobileItem(row)}</li>
          ))}
        </ul>
      )}
      <div className={cn('w-full overflow-x-auto scrollbar-thin', renderMobileItem && 'hidden md:block')}>
        <table className={cn('w-full border-collapse text-left', minWidthClass)}>
          <thead>
            <tr className="border-y border-[#E6E9F0] bg-[#F9FAFB]">
              {columns.map((column) => {
                const alignClass =
                  column.align === 'right'
                    ? 'text-right'
                    : column.align === 'center'
                      ? 'text-center'
                      : 'text-left';

                return (
                  <th
                    key={column.key}
                    scope="col"
                    className={cn(
                      'py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#667085] whitespace-nowrap',
                      dense ? 'px-2.5 first:pl-4' : 'px-4',
                      alignClass,
                      column.widthClass,
                      column.pinRight && 'sticky right-0 w-px border-l border-[#E6E9F0] bg-[#F9FAFB]',
                    )}
                  >
                    {column.sortable && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => handleSortClick(column)}
                        className={cn(
                          'inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.04em] text-[#667085] transition-colors hover:text-[#182230]',
                          column.align === 'right' && 'flex-row-reverse',
                        )}
                      >
                        <span>{column.header}</span>
                        {renderSortIcon(column)}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6E9F0] bg-white">
            {data.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'group transition-colors hover:bg-[#F9FAFB]',
                  onRowClick && 'cursor-pointer',
                )}
              >
                {columns.map((column) => {
                  const alignClass =
                    column.align === 'right'
                      ? 'text-right'
                      : column.align === 'center'
                        ? 'text-center'
                        : 'text-left';

                  return (
                    <td
                      key={column.key}
                      className={cn(
                        'text-[13px] text-[#182230]',
                        dense ? 'px-2.5 first:pl-4' : 'px-4',
                        compact ? 'py-2.5' : 'py-3',
                        alignClass,
                        column.widthClass,
                        column.pinRight && 'sticky right-0 w-px border-l border-[#E6E9F0] bg-white group-hover:bg-[#F9FAFB]',
                      )}
                    >
                      {column.render(row)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalElements > 0 && (
        <div className="flex flex-col items-center justify-between gap-2 rounded-b-[11px] border-t border-[#E6E9F0] bg-white px-4 py-2.5 sm:flex-row">
          <p className="text-[12px] text-[#667085] tabular-nums">
            Hiển thị <span className="font-medium text-[#182230]">{startIndex}</span>–
            <span className="font-medium text-[#182230]">{endIndex}</span> trong{' '}
            <span className="font-medium text-[#182230]">{pagination.totalElements}</span>
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page === 0}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              aria-label="Trang trước"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E6E9F0] bg-white px-2 text-[12px] font-medium text-[#182230] transition-colors hover:bg-[#F7F8FC] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Trước</span>
            </button>

            <span className="px-2 text-[12px] font-medium text-[#667085] tabular-nums">
              Trang {pagination.page + 1} / {pagination.totalPages}
            </span>

            <button
              type="button"
              disabled={pagination.page + 1 >= pagination.totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              aria-label="Trang sau"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E6E9F0] bg-white px-2 text-[12px] font-medium text-[#182230] transition-colors hover:bg-[#F7F8FC] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span>Sau</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

