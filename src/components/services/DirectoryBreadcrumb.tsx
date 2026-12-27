import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface DirectoryBreadcrumbProps {
  items: BreadcrumbItem[];
}

export function DirectoryBreadcrumb({ items }: DirectoryBreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#526071] mb-4"
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#64748B]" aria-hidden="true" />}
            {isLast ? (
              <span
                className="text-[#0F1E33] font-semibold truncate max-w-[180px] sm:max-w-[420px]"
                aria-current="page"
              >
                {item.label}
              </span>
            ) : item.href ? (
              <a
                href={item.href}
                onClick={(e) => {
                  if (item.onClick) {
                    e.preventDefault();
                    item.onClick();
                  }
                }}
                className="hover:text-[#0F1E33] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33] rounded-sm min-h-[28px] inline-flex items-center"
              >
                {item.label}
              </a>
            ) : (
              <button
                type="button"
                onClick={item.onClick}
                className="hover:text-[#0F1E33] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E33] rounded-sm min-h-[28px] inline-flex items-center cursor-pointer"
              >
                {item.label}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}
