export interface ElectronAPI {
  getPlatform: () => string;
  getVersion: () => string;
  minimizeWindow: () => void;
  maximizeWindow: () => void;
  closeWindow: () => void;
  setBadgeCount: (count: number) => void;
  showNotification: (title: string, body: string) => void;
  getSettings: () => Promise<Record<string, any>>;
  setSettings: (settings: Record<string, any>) => Promise<void>;
  openExternal: (url: string) => void;
  onGameEvent: (callback: (event: any) => void) => void;
  onNavigate: (callback: (route: string) => void) => void;
  onDeepLink: (callback: (url: string) => void) => void;
  onShowShortcuts: (callback: () => void) => void;
}

export function isDesktop(): boolean {
  return typeof window !== 'undefined' && 'electronAPI' in window;
}

export function getDesktopAPI(): ElectronAPI | null {
  if (isDesktop()) return (window as any).electronAPI;
  return null;
}
