import { useState } from 'react';
import { Input } from '@/components/ui/Input';

interface DateFieldProps {
  label?: string;
  'aria-label'?: string;
  value: string;
  onCommit: (value: string) => void;
  error?: string;
  className?: string;
}

/** Date input that only reports complete dates, so typing a year never triggers a request for year 2. */
export function DateField({ value, onCommit, ...props }: DateFieldProps) {
  const [draft, setDraft] = useState(value);
  const [committed, setCommitted] = useState(value);
  if (value !== committed) {
    setCommitted(value);
    setDraft(value);
  }
  return (
    <Input
      {...props}
      type="date"
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value);
        if (/^[12]\d{3}-\d{2}-\d{2}$/.test(event.target.value)) onCommit(event.target.value);
      }}
      onBlur={() => {
        if (draft === '') setDraft(value);
      }}
    />
  );
}
