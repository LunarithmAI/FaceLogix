import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowDownTrayIcon, ArrowUpTrayIcon } from '@heroicons/react/24/outline';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Loading } from '@/components/ui/Loading';
import { MetricStrip } from '@/components/ui/Metric';
import { Modal, ModalFooter } from '@/components/ui/Modal';
import { Table, TableBody, TableHead, Td, Th, Tr } from '@/components/ui/Table';
import { usersApi } from '@/services/users';
import type {
  UserImportConflict,
  UserImportConflictAction,
  UserImportPreview,
  UserImportResult,
} from '@/types/user';
import { translate as t } from '@/i18n';

const MAX_PACKAGE_BYTES = 128 * 1024 * 1024;
const CSV_TEMPLATE =
  'external_id,name,email,unit,image_1,image_2,image_3,image_4,image_5\n' +
  'EMP-001,Ada Lovelace,ada@example.com,Engineering,images/EMP-001.jpg,,,,\n';

interface UserImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (result: UserImportResult) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function downloadCsvTemplate(): void {
  const blob = new Blob([`\ufeff${CSV_TEMPLATE}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'people.csv';
  anchor.click();
  URL.revokeObjectURL(url);
}

const actionLabels: Record<UserImportConflictAction, string> = {
  skip: 'Skip this row',
  replace: 'Replace profile and faces',
};

function ConflictRow({
  conflict,
  action,
  disabled,
  onChange,
}: {
  conflict: UserImportConflict;
  action: UserImportConflictAction | undefined;
  disabled: boolean;
  onChange: (action: UserImportConflictAction) => void;
}) {
  const nameId = `conflict-${conflict.row}`;
  return (
    <li className="grid gap-x-6 gap-y-3 px-4 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
      <div className="min-w-0 text-sm">
        <p id={nameId} className="font-medium text-gray-900">
          {t('Row {{row}}: {{name}}', { row: conflict.row, name: conflict.name })}
        </p>
        <p className="mt-0.5 break-words text-gray-500">
          {t('Matches {{name}}', { name: conflict.existing_name })}{' '}
          <span className="ml-1 tabular-nums">
            {[conflict.external_id, conflict.email].filter(Boolean).join(', ')}
          </span>
        </p>
        {!conflict.allowed_actions.includes('replace') && (
          <p className="mt-0.5 text-gray-600">
            {t('Managers and administrators can only be skipped here.')}
          </p>
        )}
      </div>
      <div
        role="radiogroup"
        aria-labelledby={nameId}
        className={`flex flex-col gap-x-5 text-sm text-gray-800 sm:flex-row ${disabled ? 'opacity-60' : ''}`}
      >
        {conflict.allowed_actions.map((option) => (
          <label
            key={option}
            className={`flex min-h-9 items-center gap-2 pointer-coarse:min-h-11 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <input
              type="radio"
              className="h-4 w-4 accent-primary-600"
              name={`resolution-${conflict.row}`}
              value={option}
              checked={action === option}
              disabled={disabled}
              onChange={() => onChange(option)}
            />
            {t(actionLabels[option])}
          </label>
        ))}
      </div>
    </li>
  );
}

export function UserImportModal({ isOpen, onClose, onSuccess }: UserImportModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewGenerationRef = useRef(0);
  const [packageFile, setPackageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<UserImportPreview | null>(null);
  const [resolutions, setResolutions] = useState<
    Partial<Record<number, UserImportConflictAction>>
  >({});
  const [result, setResult] = useState<UserImportResult | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const previewMutation = useMutation({
    mutationFn: async ({ file, generation }: { file: File; generation: number }) => ({
      generation,
      preview: await usersApi.previewImport(file),
    }),
    onSuccess: ({ generation, preview: nextPreview }) => {
      if (generation !== previewGenerationRef.current) {
        return;
      }
      setPreview(nextPreview);
      setResolutions({});
      setLocalError(null);
    },
  });
  const importMutation = useMutation({
    mutationFn: async () => {
      if (packageFile === null || preview === null) {
        throw new Error('Review a ZIP package before importing.');
      }
      return usersApi.importPackage(
        packageFile,
        preview.package_sha256,
        preview.conflicts.map((conflict) => ({
          row: conflict.row,
          action: resolutions[conflict.row] as UserImportConflictAction,
        }))
      );
    },
    onSuccess: (importResult) => {
      setResult(importResult);
      onSuccess(importResult);
    },
  });

  const reset = () => {
    previewGenerationRef.current += 1;
    setPackageFile(null);
    setPreview(null);
    setResolutions({});
    setResult(null);
    setLocalError(null);
    previewMutation.reset();
    importMutation.reset();
    if (inputRef.current !== null) {
      inputRef.current.value = '';
    }
  };

  const handleClose = () => {
    if (importMutation.isPending) {
      return;
    }
    reset();
    onClose();
  };

  const handleFile = (file: File | undefined) => {
    previewGenerationRef.current += 1;
    setPreview(null);
    setResolutions({});
    setResult(null);
    previewMutation.reset();
    importMutation.reset();
    // Clearing the input lets the same path be picked again after the ZIP was fixed on disk.
    if (inputRef.current !== null) {
      inputRef.current.value = '';
    }
    if (file === undefined) {
      setPackageFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith('.zip')) {
      setPackageFile(null);
      setLocalError('Choose a ZIP package containing people.csv and the referenced images.');
      return;
    }
    if (file.size > MAX_PACKAGE_BYTES) {
      setPackageFile(null);
      setLocalError('The ZIP package exceeds the 128 MB limit.');
      return;
    }
    setPackageFile(file);
    setLocalError(null);
  };

  const allConflictsResolved =
    preview !== null &&
    preview.conflicts.every((conflict) => {
      const action = resolutions[conflict.row];
      return action !== undefined && conflict.allowed_actions.includes(action);
    });
  const importableCount =
    preview === null
      ? 0
      : preview.ready_count +
        preview.conflicts.filter((conflict) => resolutions[conflict.row] === 'replace').length;
  const requestError =
    localError ?? previewMutation.error?.message ?? importMutation.error?.message ?? null;

  const isBusy = previewMutation.isPending || importMutation.isPending;
  const unresolvedCount =
    preview === null
      ? 0
      : preview.conflicts.filter((conflict) => resolutions[conflict.row] === undefined).length;
  const isSettled = preview !== null && preview.error_count === 0;

  const requestReview = () => {
    if (packageFile === null) {
      return;
    }
    const generation = previewGenerationRef.current + 1;
    previewGenerationRef.current = generation;
    importMutation.reset();
    previewMutation.mutate({ file: packageFile, generation });
  };

  const resolveAll = (action: UserImportConflictAction) => {
    setResolutions(
      Object.fromEntries(
        (preview?.conflicts ?? []).map((conflict) => [
          conflict.row,
          conflict.allowed_actions.includes(action) ? action : 'skip',
        ])
      )
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t('Import people')}
      description={t('Add or update up to 100 people from one ZIP file. Nothing is saved unless every row succeeds.')}
      size="full"
      showCloseButton={!importMutation.isPending}
    >
      {result !== null ? (
        <>
          <div role="status" aria-live="polite">
            <h3 className="mb-1 text-lg font-semibold text-gray-900">{t('Import complete')}</h3>
            <p className="text-gray-600">
              {t('Created {{created}}, replaced {{replaced}}, and skipped {{skipped}} people. Stored {{embeddings}} face photos.', {
                created: result.created_count,
                replaced: result.replaced_count,
                skipped: result.skipped_count,
                embeddings: result.embeddings_count,
              })}
            </p>
          </div>
          <ModalFooter className="sm:mt-6">
            <Button type="button" onClick={handleClose}>
              {t('Close')}
            </Button>
          </ModalFooter>
        </>
      ) : (
        <>
          <div className={preview === null ? 'grid gap-x-8 gap-y-6 md:grid-cols-2' : ''}>
            <label
              htmlFor="people-import-package"
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(!isBusy);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setIsDragging(false);
                if (!isBusy) {
                  handleFile(event.dataTransfer.files[0]);
                }
              }}
              className={`flex rounded-lg border has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
                isDragging ? 'border-primary-500 bg-primary-50' : 'border-gray-300 hover:border-gray-400'
              } ${isBusy ? 'cursor-not-allowed' : 'cursor-pointer'} ${
                preview === null
                  ? 'min-h-48 flex-col items-center justify-center border-dashed px-4 py-6 text-center'
                  : 'items-center justify-between gap-4 px-4 py-3'
              }`}
            >
              {preview === null && (
                <ArrowUpTrayIcon className="mb-3 h-6 w-6 text-gray-500" aria-hidden="true" />
              )}
              <span className="min-w-0">
                <span className="block break-all font-medium text-gray-900">
                  {packageFile === null ? t('Choose a ZIP package') : packageFile.name}
                </span>
                <span className="mt-0.5 block text-sm text-gray-500">
                  {packageFile === null
                    ? t('Or drop it here. You can review it before anything is saved.')
                    : formatBytes(packageFile.size)}
                </span>
              </span>
              {packageFile !== null && !isBusy && (
                <span
                  className={`shrink-0 text-sm font-medium text-primary-700 ${preview === null ? 'mt-3' : ''}`}
                >
                  {t('Choose another file')}
                </span>
              )}
              <input
                ref={inputRef}
                id="people-import-package"
                type="file"
                accept=".zip,application/zip"
                className="sr-only"
                disabled={isBusy}
                onChange={(event) => handleFile(event.target.files?.[0])}
              />
            </label>

            {preview === null && (
              <section aria-labelledby="package-format-heading" className="text-sm text-gray-600">
                <h3 id="package-format-heading" className="font-semibold text-gray-900">
                  {t('What goes in the ZIP')}
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5">
                  <li>{t('people.csv at the top level, with one row per person')}</li>
                  <li>{t('Required columns: external_id, name, image_1')}</li>
                  <li>{t('Optional columns: email, unit, image_2 to image_5')}</li>
                  <li>{t('The JPEG or PNG photos those rows point to, up to 10 MB each')}</li>
                  <li>{t('No more than 128 MB in total')}</li>
                </ul>
                <p className="mt-3">{t('Everyone is imported with the member role.')}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  leftIcon={<ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />}
                  onClick={downloadCsvTemplate}
                  className="-ml-3 mt-2"
                >
                  {t('Download CSV template')}
                </Button>
              </section>
            )}
          </div>

          {requestError !== null && (
            <Alert className="mt-4">
              <p>{t(requestError)}</p>
              {importMutation.isError && (
                <button
                  type="button"
                  className="mt-1 font-medium underline"
                  onClick={requestReview}
                >
                  {t('Review package again')}
                </button>
              )}
            </Alert>
          )}

          {preview !== null && (
            <section className="mt-6" aria-labelledby="review-heading">
              <h3 id="review-heading" className="mb-3 font-semibold text-gray-900">
                {t('Review {{rows}} CSV rows', { rows: preview.total_rows })}
              </h3>
              <MetricStrip
                className="grid-cols-3"
                items={[
                  { label: t('New people'), value: preview.ready_count },
                  { label: t('Already here'), value: preview.conflict_count },
                  {
                    label: t('Errors'),
                    value: preview.error_count,
                    tone: preview.error_count > 0 ? 'danger' : 'default',
                  },
                ]}
              />

              {preview.errors.length > 0 && (
                <div className="mt-6" role="alert">
                  <h4 className="font-semibold text-gray-900">{t('Fix these rows first')}</h4>
                  <p className="mt-1 text-sm text-gray-600">
                    {t('Correct them in the ZIP, then choose the file again.')}
                  </p>
                  <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-border">
                    <Table label={t('Import errors')}>
                      <TableHead>
                        <Th>{t('Row')}</Th>
                        <Th>{t('Column')}</Th>
                        <Th className="w-full">{t('Problem')}</Th>
                      </TableHead>
                      <TableBody>
                        {preview.errors.map((error, index) => (
                          <Tr key={`${error.row ?? 'package'}-${error.code}-${index}`}>
                            <Td className="font-medium text-gray-900">{error.row ?? '–'}</Td>
                            <Td>{error.field ?? '–'}</Td>
                            <Td className="text-red-700">{t(error.message)}</Td>
                          </Tr>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {preview.conflicts.length > 0 && (
                <div className="mt-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h4 id="conflicts-heading" className="font-semibold text-gray-900">
                        {t('Decide what happens to people already here')}
                      </h4>
                      <p className="mt-1 max-w-xl text-sm text-gray-600">
                        {t('Replacing overwrites the name, email, unit, and face photos with the file, including blank cells. Skipping changes nothing.')}
                      </p>
                    </div>
                    {preview.conflicts.length > 1 && (
                      <div className="flex shrink-0 gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={importMutation.isPending}
                          onClick={() => resolveAll('skip')}
                        >
                          {t('Skip all')}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={importMutation.isPending}
                          onClick={() => resolveAll('replace')}
                        >
                          {t('Replace all')}
                        </Button>
                      </div>
                    )}
                  </div>
                  <ul
                    aria-labelledby="conflicts-heading"
                    className="mt-3 divide-y divide-gray-100 rounded-lg border border-border"
                  >
                    {preview.conflicts.map((conflict) => (
                      <ConflictRow
                        key={conflict.row}
                        conflict={conflict}
                        action={resolutions[conflict.row]}
                        disabled={importMutation.isPending}
                        onChange={(action) =>
                          setResolutions((current) => ({ ...current, [conflict.row]: action }))
                        }
                      />
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {importMutation.isPending && (
            <Loading
              className="mt-6"
              text={t('Checking every face photo. Keep this dialog open until it finishes.')}
            />
          )}

          <ModalFooter className="sm:mt-6">
            {isSettled && unresolvedCount > 0 && (
              <p className="text-sm text-gray-600 sm:mr-auto" role="status">
                {t(
                  unresolvedCount === 1
                    ? '{{count}} person still needs a decision'
                    : '{{count}} people still need a decision',
                  { count: unresolvedCount }
                )}
              </p>
            )}
            {isSettled && unresolvedCount === 0 && importableCount === 0 && (
              <p className="text-sm text-gray-600 sm:mr-auto" role="status">
                {t('Every row is skipped, so there is nothing to import.')}
              </p>
            )}
            <Button
              type="button"
              variant="secondary"
              onClick={handleClose}
              disabled={importMutation.isPending}
            >
              {t('Cancel')}
            </Button>
            {preview === null ? (
              <Button
                type="button"
                onClick={requestReview}
                disabled={packageFile === null}
                isLoading={previewMutation.isPending}
                loadingText={t('Reviewing package')}
              >
                {t('Review package')}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => importMutation.mutate()}
                disabled={preview.error_count > 0 || !allConflictsResolved || importableCount === 0}
                isLoading={importMutation.isPending}
                loadingText={t('Importing people')}
              >
                {importableCount === 0
                  ? t('Import')
                  : t(importableCount === 1 ? 'Import {{count}} person' : 'Import {{count}} people', {
                      count: importableCount,
                    })}
              </Button>
            )}
          </ModalFooter>
        </>
      )}
    </Modal>
  );
}

export default UserImportModal;
