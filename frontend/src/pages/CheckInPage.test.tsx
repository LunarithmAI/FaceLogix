import type * as ReactModule from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CameraViewHandle } from '@/components/camera/CameraView';
import { useCheckIn } from '@/hooks/useCheckIn';
import { CheckInPage } from '@/pages/CheckInPage';
import { devicesApi } from '@/services/devices';
import { useAuthStore } from '@/stores/authStore';

const cameraState = vi.hoisted(() => ({ frame: null as string | null }));
vi.mock('@/components/camera/CameraView', async () => {
  const React = await vi.importActual<typeof ReactModule>('react');
  return {
    CameraView: React.forwardRef<CameraViewHandle>(function MockCameraView(_, ref) {
      React.useImperativeHandle(ref, () => ({ captureFrame: () => cameraState.frame }));
      return React.createElement('div', null, 'Live camera preview');
    }),
  };
});
vi.mock('@/hooks/useCheckIn', () => ({ useCheckIn: vi.fn() }));
vi.mock('@/services/devices', () => ({
  devicesApi: { heartbeat: vi.fn() },
}));

describe('check-in page states', () => {
  beforeEach(() => {
    cameraState.frame = null;
    const settings = {
      allow_check_in: true,
      allow_check_out: true,
      default_mode: 'check_in' as const,
      camera_facing: 'user' as const,
    };
    useAuthStore.setState({
      session: {
        kind: 'device',
        device: { id: 'device-id', org_id: 'org-id', name: 'Front desk', settings },
        access_token: 'device-token',
        token_type: 'bearer',
      },
    });
    vi.mocked(devicesApi).heartbeat.mockResolvedValue(settings);
    vi.mocked(useCheckIn).mockReturnValue({
      checkIn: vi.fn().mockResolvedValue({ status: 'success', message: 'Recorded' }),
      checkOut: vi.fn().mockResolvedValue({ status: 'success', message: 'Recorded' }),
      isLoading: false,
      result: null,
      error: null,
      lastCheckType: null,
      reset: vi.fn(),
    });
  });

  it('shows a visible error when no camera frame is ready', async () => {
    const user = userEvent.setup();
    render(<CheckInPage />);

    await user.click(screen.getByRole('button', { name: 'Check in' }));

    expect(screen.getByRole('alert')).toHaveTextContent('camera is not ready');
  });

  it('shows normalized request errors', () => {
    vi.mocked(useCheckIn).mockReturnValue({
      checkIn: vi.fn(),
      checkOut: vi.fn(),
      isLoading: false,
      result: null,
      error: new Error('Unable to reach the attendance service'),
      lastCheckType: null,
      reset: vi.fn(),
    });

    render(<CheckInPage />);

    expect(screen.getByRole('alert')).toHaveTextContent('Unable to reach the attendance service');
  });

  it('announces PAD rejection and keeps the settings heartbeat running', () => {
    const intervalSpy = vi.spyOn(window, 'setInterval');
    vi.mocked(useCheckIn).mockReturnValue({
      checkIn: vi.fn(),
      checkOut: vi.fn(),
      isLoading: false,
      result: { status: 'spoof_detected', message: 'Liveness verification failed' },
      error: null,
      lastCheckType: 'check_in',
      reset: vi.fn(),
    });

    render(<CheckInPage />);

    expect(screen.getByRole('alert')).toHaveTextContent('Could not confirm a live person');
    expect(intervalSpy).toHaveBeenCalledWith(expect.any(Function), 60_000);
    expect('captureFrame' in window).toBe(false);
  });

  it('records the action of the button that was tapped', async () => {
    const user = userEvent.setup();
    cameraState.frame = 'data:image/jpeg;base64,frame';
    render(<CheckInPage />);

    await user.click(screen.getByRole('button', { name: 'Check out' }));

    const hook = vi.mocked(useCheckIn).mock.results[0].value as ReturnType<typeof useCheckIn>;
    expect(hook.checkOut).toHaveBeenCalledWith('data:image/jpeg;base64,frame');
    expect(hook.checkIn).not.toHaveBeenCalled();
  });

  it('shows the recognised name and leaves both actions ready for the next person', () => {
    vi.mocked(useCheckIn).mockReturnValue({
      checkIn: vi.fn(),
      checkOut: vi.fn(),
      isLoading: false,
      result: {
        status: 'success',
        message: 'Welcome, Amara Okafor.',
        user_name: 'Amara Okafor',
        check_type: 'check_in',
        timestamp: '2026-12-26T08:02:00',
      },
      error: null,
      lastCheckType: 'check_in',
      reset: vi.fn(),
    });

    render(<CheckInPage />);

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Checked in');
    expect(status).toHaveTextContent('08:02');
    expect(status).toHaveTextContent('Amara Okafor');
    expect(screen.getByRole('button', { name: 'Check in' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Check out' })).toBeEnabled();
  });

  it('only offers the actions an administrator has enabled', async () => {
    vi.mocked(devicesApi).heartbeat.mockResolvedValue({
      allow_check_in: false,
      allow_check_out: true,
      default_mode: 'check_out',
      camera_facing: 'user',
    });

    render(<CheckInPage />);

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Check in' })).not.toBeInTheDocument()
    );
    expect(screen.getByRole('button', { name: 'Check out' })).toBeInTheDocument();
  });

  it('asks before signing the kiosk out', async () => {
    const user = userEvent.setup();
    const logout = vi.fn().mockResolvedValue(undefined);
    useAuthStore.setState({ logout });
    render(<CheckInPage />);

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(logout).not.toHaveBeenCalled();

    const dialog = within(screen.getByRole('dialog', { name: 'Sign out this kiosk?' }));
    await user.click(dialog.getByRole('button', { name: 'Sign out' }));
    expect(logout).toHaveBeenCalledOnce();
  });
});
