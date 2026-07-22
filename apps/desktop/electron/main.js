const {
  app,
  BrowserWindow,
  Menu,
  globalShortcut,
  Tray,
  nativeImage,
  ipcMain,
  dialog,
  Notification,
  shell
} = require('electron');
const path = require('path');
const { createTray } = require('./tray');
const { setupAutoUpdater } = require('./updater');

const isDev = !app.isPackaged;
const WEB_DEV_URL = 'http://localhost:3000';
const WEB_PROD_URL = 'https://typequest.app';

let mainWindow = null;
let splashWindow = null;
let tray = null;
let isQuitting = false;

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

app.setAsDefaultProtocolClient('typequest');

app.commandLine.appendSwitch('disable-software-rasterizer');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('ignore-gpu-blacklist');

function getWebURL() {
  return isDev ? WEB_DEV_URL : WEB_PROD_URL;
}

function createSplashScreen() {
  splashWindow = new BrowserWindow({
    width: 480,
    height: 320,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  splashWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(`
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100vh;
          background: linear-gradient(135deg, #0f0c29, #302b63, #24243e);
          font-family: 'Segoe UI', system-ui, sans-serif;
          color: #fff;
          overflow: hidden;
          border-radius: 16px;
        }
        .splash {
          text-align: center;
          animation: pulse 1.5s ease-in-out infinite;
        }
        .splash-logo {
          font-size: 64px;
          margin-bottom: 16px;
        }
        .splash-title {
          font-size: 28px;
          font-weight: 700;
          letter-spacing: 2px;
          background: linear-gradient(90deg, #f7971e, #ffd200);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .splash-sub {
          font-size: 14px;
          opacity: 0.7;
          margin-top: 8px;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      </style>
    </head>
    <body>
      <div class="splash">
        <div class="splash-logo">⚔️⌨️</div>
        <div class="splash-title">TypeQuest</div>
        <div class="splash-sub">Master the Keyboard</div>
      </div>
    </body>
    </html>
  `)}`);

  splashWindow.center();
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 768,
    minWidth: 1024,
    minHeight: 600,
    icon: path.join(__dirname, '..', 'assets', 'icons', 'icon.png'),
    show: false,
    backgroundColor: '#0f0c29',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      webgl: true,
      enableWebSQL: false
    }
  });

  mainWindow.loadURL(getWebURL());

  mainWindow.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
      splashWindow = null;
    }
    mainWindow.show();
    if (isDev) mainWindow.webContents.openDevTools({ mode: 'detach' });
  });

  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.setZoomFactor(1);
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  return mainWindow;
}

function createAppMenu() {
  const template = [
    {
      label: 'TypeQuest',
      submenu: [
        {
          label: 'About TypeQuest',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About TypeQuest',
              message: 'TypeQuest v' + app.getVersion(),
              detail: 'Master the Keyboard\n\nA typing game that helps you improve your speed and accuracy.'
            });
          }
        },
        { type: 'separator' },
        {
          label: 'Settings',
          accelerator: 'CmdOrCtrl+,',
          click: () => mainWindow.webContents.send('navigate', '/settings')
        },
        { type: 'separator' },
        {
          label: 'Quit',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            isQuitting = true;
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Arena',
          accelerator: 'CmdOrCtrl+1',
          click: () => mainWindow.webContents.send('navigate', '/arena')
        },
        {
          label: 'Practice',
          accelerator: 'CmdOrCtrl+2',
          click: () => mainWindow.webContents.send('navigate', '/practice')
        },
        {
          label: 'Shop',
          accelerator: 'CmdOrCtrl+3',
          click: () => mainWindow.webContents.send('navigate', '/shop')
        },
        {
          label: 'Profile',
          accelerator: 'CmdOrCtrl+4',
          click: () => mainWindow.webContents.send('navigate', '/profile')
        },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'close' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Keyboard Shortcuts',
          accelerator: 'CmdOrCtrl+/',
          click: () => mainWindow.webContents.send('show-shortcuts')
        },
        {
          label: 'Report Issue',
          click: () => shell.openExternal('https://github.com/typequest/typequest/issues')
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function registerGlobalShortcuts() {
  globalShortcut.register('CommandOrControl+Shift+A', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
      mainWindow.webContents.send('navigate', '/arena');
    }
  });

  globalShortcut.register('CommandOrControl+Shift+P', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
      mainWindow.webContents.send('navigate', '/practice');
    }
  });
}

function setupIPCHandlers() {
  ipcMain.handle('get-platform', () => process.platform);
  ipcMain.handle('get-version', () => app.getVersion());

  ipcMain.on('minimize-window', () => {
    if (mainWindow) mainWindow.minimize();
  });

  ipcMain.on('maximize-window', () => {
    if (mainWindow) {
      if (mainWindow.isMaximized()) {
        mainWindow.unmaximize();
      } else {
        mainWindow.maximize();
      }
    }
  });

  ipcMain.on('close-window', () => {
    if (mainWindow) mainWindow.close();
  });

  ipcMain.on('set-badge-count', (_, count) => {
    if (tray) {
      tray.setBadgeCount(count);
    }
    app.setBadgeCount(count);
  });

  ipcMain.on('show-notification', (_, { title, body }) => {
    if (Notification.isSupported()) {
      const notification = new Notification({
        title,
        body,
        icon: path.join(__dirname, '..', 'assets', 'icons', 'icon.png')
      });
      notification.on('click', () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      });
      notification.show();
    }
  });

  ipcMain.handle('get-settings', () => {
    const Store = require('electron-store');
    try {
      const store = new Store({ name: 'typequest-settings' });
      return store.store;
    } catch {
      return {};
    }
  });

  ipcMain.handle('set-settings', (_, settings) => {
    const Store = require('electron-store');
    try {
      const store = new Store({ name: 'typequest-settings' });
      store.set(settings);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.on('open-external', (_, url) => {
    shell.openExternal(url);
  });

  ipcMain.on('game-event', (_, event) => {
    if (mainWindow) {
      mainWindow.webContents.send('game-event', event);
    }
  });
}

app.whenReady().then(() => {
  createSplashScreen();
  createAppMenu();
  setupIPCHandlers();
  createMainWindow();
  tray = createTray(mainWindow, app);
  registerGlobalShortcuts();
  setupAutoUpdater(mainWindow);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    } else if (mainWindow) {
      mainWindow.show();
    }
  });

  app.on('open-url', (event, url) => {
    event.preventDefault();
    if (mainWindow) {
      mainWindow.show();
      mainWindow.webContents.send('deep-link', url);
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
