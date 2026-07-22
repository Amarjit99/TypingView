'use client';

import { useEffect, useState, useCallback } from 'react';
import { getDesktopAPI, isDesktop, type ElectronAPI } from '@/lib/desktop-bridge';

interface DesktopState {
  platform: string;
  version: string;
  isDesktop: boolean;
  api: ElectronAPI | null;
}

export function useDesktop() {
  const [state, setState] = useState<DesktopState>({
    platform: '',
    version: '',
    isDesktop: false,
    api: null
  });

  useEffect(() => {
    const api = getDesktopAPI();
    if (!api) return;

    setState({ platform: '', version: '', isDesktop: true, api });

    api.getPlatform().then((platform: string) => {
      setState(prev => ({ ...prev, platform }));
    });

    api.getVersion().then((version: string) => {
      setState(prev => ({ ...prev, version }));
    });
  }, []);

  const minimize = useCallback(() => state.api?.minimizeWindow(), [state.api]);
  const maximize = useCallback(() => state.api?.maximizeWindow(), [state.api]);
  const close = useCallback(() => state.api?.closeWindow(), [state.api]);

  const setBadge = useCallback((count: number) => {
    state.api?.setBadgeCount(count);
  }, [state.api]);

  const notify = useCallback((title: string, body: string) => {
    state.api?.showNotification(title, body);
  }, [state.api]);

  const getSettings = useCallback(async () => {
    return state.api?.getSettings() ?? Promise.resolve({});
  }, [state.api]);

  const setSettings = useCallback(async (settings: Record<string, any>) => {
    await state.api?.setSettings(settings);
  }, [state.api]);

  const openUrl = useCallback((url: string) => {
    state.api?.openExternal(url);
  }, [state.api]);

  return {
    ...state,
    minimize,
    maximize,
    close,
    setBadge,
    notify,
    getSettings,
    setSettings,
    openUrl
  };
}
