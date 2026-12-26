import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';

interface TableProps {
  /** Accessible name; the scroll region is focusable so keyboard users can pan it. */
  label: string;
  children: ReactNode;
  className?: string;
}

export function Table({ label, children, className = '' }: TableProps) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="relative overflow-x-auto focus-visible:outline-offset-[-2px]"
    >
      <table className={`w-full border-collapse text-left text-sm ${className}`}>{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-border bg-gray-50 text-gray-500">
      <tr>{children}</tr>
    </thead>
  );
}

interface CellAlign {
  align?: 'left' | 'right';
}

export function Th({
  align = 'left',
  className = '',
  children,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & CellAlign) {
  return (
    <th
      scope="col"
      className={`whitespace-nowrap px-4 py-2.5 font-medium first:pl-5 last:pr-5 ${align === 'right' ? 'text-right' : ''} ${className}`}
      {...props}
    >
      {children}
    </th>
  );
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-gray-100">{children}</tbody>;
}

export function Tr({ className = '', children, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={`hover:bg-gray-50 ${className}`} {...props}>
      {children}
    </tr>
  );
}

export function Td({
  align = 'left',
  className = '',
  children,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement> & CellAlign) {
  return (
    <td
      className={`px-4 py-3 align-middle text-gray-600 first:pl-5 last:pr-5 ${align === 'right' ? 'text-right' : ''} ${className}`}
      {...props}
    >
      {children}
    </td>
  );
}
