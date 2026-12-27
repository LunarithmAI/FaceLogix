import { useId } from 'react';
import { translate as t } from '@/i18n';

interface ThresholdFieldProps {
  label: string;
  /** Spoken name with the current value; the visible label shows the two separately. */
  accessibleLabel: string;
  description: string;
  lowerEffect: string;
  higherEffect: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  disabled: boolean;
  onChange: (value: number) => void;
}

const formatPercent = (value: number) => `${Math.round(value * 100)}%`;

export function ThresholdField({
  label,
  accessibleLabel,
  description,
  lowerEffect,
  higherEffect,
  value,
  defaultValue,
  min,
  max,
  disabled,
  onChange,
}: ThresholdFieldProps) {
  const id = useId();
  const defaultFraction = (defaultValue - min) / (max - min);
  const isDefault = formatPercent(value) === formatPercent(defaultValue);

  return (
    // Subgrid keeps sliders side by side level when one field's text wraps to more lines.
    <div className="row-span-3 grid grid-rows-subgrid gap-y-0">
      <div>
        <div className="flex items-end justify-between gap-4">
          <label htmlFor={id} className="text-sm font-medium text-gray-800">
            {label}
          </label>
          <span
            className={`text-2xl font-semibold leading-none tracking-tight tabular-nums ${disabled ? 'text-gray-500' : 'text-gray-900'}`}
            aria-hidden="true"
          >
            {formatPercent(value)}
          </span>
        </div>
        <p id={`${id}-description`} className="mt-1.5 text-sm text-gray-500">
          {description}
        </p>
      </div>
      <div className="pt-4">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={0.01}
          value={value}
          aria-label={accessibleLabel}
          aria-valuetext={formatPercent(value)}
          aria-describedby={`${id}-description ${id}-effects`}
          disabled={disabled}
          onChange={(event) => onChange(Number(event.target.value))}
          className="block h-6 w-full cursor-pointer accent-primary-600 disabled:cursor-not-allowed"
        />
        <div className="relative mt-1 flex h-5 justify-between text-sm tabular-nums text-gray-500">
          <span>{formatPercent(min)}</span>
          {/* The native thumb is 1rem wide, so its centre never reaches the track ends. */}
          <button
            type="button"
            disabled={disabled || isDefault}
            onClick={() => onChange(defaultValue)}
            className="absolute -translate-x-1/2 whitespace-nowrap rounded font-medium text-primary-700 enabled:cursor-pointer enabled:hover:underline disabled:font-normal disabled:text-gray-600"
            style={{ left: `calc(0.5rem + ${defaultFraction} * (100% - 1rem))` }}
          >
            <span className="absolute -top-1 left-1/2 h-1.5 w-px bg-gray-400" aria-hidden="true" />
            {isDefault
              ? t('Default')
              : t('Reset to {{percent}}', { percent: formatPercent(defaultValue) })}
          </button>
          <span>{formatPercent(max)}</span>
        </div>
      </div>
      <dl
        id={`${id}-effects`}
        className="mt-4 grid grid-cols-2 gap-x-6 border-t border-border pt-3 text-sm"
      >
        <div>
          <dt className="font-medium text-gray-800">{t('Lower')}</dt>
          <dd className="mt-0.5 text-balance text-gray-500">{lowerEffect}</dd>
        </div>
        <div className="text-right">
          <dt className="font-medium text-gray-800">{t('Higher')}</dt>
          <dd className="mt-0.5 text-balance text-gray-500">{higherEffect}</dd>
        </div>
      </dl>
    </div>
  );
}
