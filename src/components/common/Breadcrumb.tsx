import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

export interface BreadcrumbItem {
  label: string;
  path?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav aria-label="Điều hướng phân cấp" className={cn('flex items-center gap-1.5 text-[13px]', className)}>
      <ol className="flex items-center gap-1.5">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="flex items-center gap-1.5 whitespace-nowrap">
              {idx > 0 && (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#98A2B3]" aria-hidden="true" />
              )}
              {item.path && !isLast ? (
                <Link
                  to={item.path}
                  className="font-medium text-[#667085] transition-colors hover:text-[#182230]"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={cn(
                    isLast ? 'font-semibold text-[#182230]' : 'font-medium text-[#667085]',
                  )}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

