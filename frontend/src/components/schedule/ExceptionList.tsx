import { EllipsisHorizontalIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/Button';
import { DisclosureMenu, disclosureMenuItemClass } from '@/components/ui/DisclosureMenu';
import type { CalendarException } from '@/services/calendar';
import { translate as t } from '@/i18n';
import { formatDate } from '@/utils/date';
import { describeException } from './exceptions';
import { KindIcon } from './KindIcon';

interface ExceptionListProps {
  exceptions: CalendarException[];
  unitNames: Map<string, string>;
  canEdit: boolean;
  onShow: (exception: CalendarException) => void;
  onEdit: (exception: CalendarException) => void;
  onDelete: (exception: CalendarException) => void;
}

/** Exceptions in the given order, under month headings. */
export function ExceptionList({
  exceptions,
  unitNames,
  canEdit,
  onShow,
  onEdit,
  onDelete,
}: ExceptionListProps) {
  const months = new Map<string, CalendarException[]>();
  for (const exception of exceptions) {
    const month = exception.exception_date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), exception]);
  }

  return (
    <>
      {[...months].map(([month, items], index) => (
        <section key={month}>
          <h3
            className={`border-b border-border bg-gray-50 px-5 py-2 text-sm font-medium text-gray-600 ${
              index > 0 ? 'border-t' : ''
            }`}
          >
            {formatDate(`${month}-01`, 'LLLL yyyy')}
          </h3>
          <ul className="divide-y divide-gray-100">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-2 py-1 pl-3 pr-3">
                <Button
                  type="button"
                  variant="ghost"
                  className="min-w-0 flex-1 !justify-start gap-4 !whitespace-normal !px-2 py-2 text-left font-normal"
                  title={t('Show in calendar')}
                  onClick={() => onShow(item)}
                >
                  <time dateTime={item.exception_date} className="w-9 shrink-0 text-center">
                    <span className="block text-xl font-semibold leading-tight text-gray-900">
                      {item.exception_date.slice(8)}
                    </span>
                    <span className="block text-xs text-gray-500">
                      {formatDate(item.exception_date, 'EEE')}
                    </span>
                  </time>
                  <span className="min-w-0">
                    <span className="block font-medium text-gray-900">{item.name}</span>
                    <span className="mt-0.5 flex items-start gap-1.5 text-gray-600">
                      <KindIcon kind={item.kind} className="mt-0.5" />
                      {describeException(item, unitNames)}
                    </span>
                  </span>
                </Button>
                {canEdit && (
                  <DisclosureMenu
                    label={t('Actions for {{name}}', { name: item.name })}
                    trigger={
                      <EllipsisHorizontalIcon className="mx-auto h-5 w-5" aria-hidden="true" />
                    }
                    triggerClassName="shrink-0 text-gray-600 hover:bg-gray-100"
                  >
                    {(close) => (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          className={disclosureMenuItemClass}
                          onClick={() => {
                            close();
                            onEdit(item);
                          }}
                        >
                          {t('Edit')}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className={`${disclosureMenuItemClass} text-red-700`}
                          onClick={() => {
                            close();
                            onDelete(item);
                          }}
                        >
                          {t('Delete')}
                        </button>
                      </>
                    )}
                  </DisclosureMenu>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
