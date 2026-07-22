const { Tray, Menu, nativeImage } = require('electron');
const path = require('path');

let tray = null;

function createTray(mainWindow, app) {
  const iconPath = path.join(__dirname, '..', 'assets', 'icons', 'icon.png');
  let trayIcon;

  try {
    trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) {
      trayIcon = nativeImage.createEmpty();
    }
  } catch {
    trayIcon = nativeImage.createEmpty();
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('TypeQuest - Master the Keyboard');

  function updateMenu(online = true) {
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Show TypeQuest',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          }
        }
      },
      {
        label: 'Hide Window',
        click: () => {
          if (mainWindow) mainWindow.hide();
        }
      },
      { type: 'separator' },
      {
        label: 'Arena',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
            mainWindow.webContents.send('navigate', '/arena');
          }
        }
      },
      {
        label: 'Practice',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
            mainWindow.webContents.send('navigate', '/practice');
          }
        }
      },
      {
        label: 'Shop',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
            mainWindow.webContents.send('navigate', '/shop');
          }
        }
      },
      { type: 'separator' },
      {
        label: online ? '🟢 Online' : '🔴 Offline',
        enabled: false
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => {
          app.isQuitting = true;
          app.quit();
        }
      }
    ]);

    tray.setContextMenu(contextMenu);
  }

  updateMenu(true);

  tray.on('double-click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.hide();
      } else {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });

  tray.setBadgeCount = (count) => {
    if (count > 0) {
      tray.setToolTip(`TypeQuest (${count} notifications)`);
    } else {
      tray.setToolTip('TypeQuest - Master the Keyboard');
    }
  };

  return tray;
}

module.exports = { createTray };
