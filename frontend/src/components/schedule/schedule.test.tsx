import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Shift } from '@/types/shift';
import type { Unit } from '@/types/unit';
import { AssignShiftPanel } from './AssignShiftPanel';
import { coverageForWeekday } from './coverage';
import { ShiftForm } from './ShiftForm';

const api = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn(), assignUnit: vi.fn() }));
vi.mock('@/services/shifts', () => ({ shiftsApi: api }));

const night: Shift = {
  id: 'night',
  org_id: 'org',
  name: 'Night',
  start_time: '22:00:00',
  end_time: '06:00:00',
  late_grace_minutes: 10,
  early_departure_grace_minutes: 10,
  scheduled_weekdays: [0, 1, 2, 3, 4],
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};
const unit = (id: string, name: string, isActive: boolean): Unit => ({
  id,
  org_id: 'org',
  name,
  kind: 'department',
  is_active: isActive,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

function renderWithClient(children: ReactNode) {
  return render(<QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>);
}

beforeEach(() => vi.clearAllMocks());

describe('coverageForWeekday', () => {
  it('carries an overnight shift into the next morning', () => {
    // Monday has no Sunday night before it; Saturday still has the tail of Friday night.
    expect(coverageForWeekday([night], 0)).toEqual([
      { start: 0, end: 1320, count: 0 },
      { start: 1320, end: 1440, count: 1 },
    ]);
    expect(coverageForWeekday([night], 5)).toEqual([
      { start: 0, end: 360, count: 1 },
      { start: 360, end: 1440, count: 0 },
    ]);
    expect(coverageForWeekday([night], 6)).toEqual([{ start: 0, end: 1440, count: 0 }]);
  });

  it('counts overlapping shifts', () => {
    const day: Shift = { ...night, id: 'day', start_time: '20:00:00', end_time: '23:00:00' };
    expect(coverageForWeekday([night, day], 0).map((segment) => segment.count)).toEqual([0, 1, 2, 1]);
  });
});

describe('ShiftForm', () => {
  it('sends only the name when a shift is renamed', async () => {
    const onClose = vi.fn();
    renderWithClient(<ShiftForm source={night} shiftId="night" timingLocked onClose={onClose} />);
    expect(screen.getByLabelText('Starts')).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Shift name'), { target: { value: 'Late night' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save shift' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.update).toHaveBeenCalledWith('night', { name: 'Late night' });
  });

  it('adds a new shift when duplicating', async () => {
    const onClose = vi.fn();
    renderWithClient(<ShiftForm source={night} onClose={onClose} />);
    fireEvent.change(screen.getByLabelText('Shift name'), { target: { value: ' Night B ' } });
    fireEvent.click(screen.getByLabelText('Friday'));
    fireEvent.click(screen.getByRole('button', { name: 'Add shift' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.create).toHaveBeenCalledWith({
      name: 'Night B',
      start_time: '22:00',
      end_time: '06:00',
      late_grace_minutes: 10,
      early_departure_grace_minutes: 10,
      scheduled_weekdays: [0, 1, 2, 3],
    });
  });
});

describe('AssignShiftPanel', () => {
  it('offers active units only and needs an explicit choice to remove a shift', async () => {
    renderWithClient(
      <AssignShiftPanel
        units={[unit('a', 'Line A', true), unit('b', 'Closed line', false)]}
        shifts={[night]}
        people={[]}
      />
    );
    expect(screen.queryByRole('option', { name: 'Closed line' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Effective from'), { target: { value: '2027-01-04' } });
    fireEvent.change(screen.getByLabelText('Unit'), { target: { value: 'a' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply to unit' }));
    expect(api.assignUnit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Shift'), { target: { value: 'none' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply to unit' }));
    expect(await screen.findByText('Shift removed from Line A from Jan 4, 2027')).toBeInTheDocument();
    expect(api.assignUnit).toHaveBeenCalledWith('a', null, '2027-01-04');
  });
});
