import { app, BrowserWindow, Menu } from 'electron';
import path from 'path';
import { initDatabase } from './database';
import { registerIpcHandlers } from './ipc-handlers';
import { seedTemplatesIfNeeded } from './services/template-manager.service';

let mainWindow: BrowserWindow | null = null;

const isDev = !app.isPackaged;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 700,
    title: 'DocumentsFiller',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  // Initialize database
  initDatabase();

  // Register all IPC handlers
  registerIpcHandlers();

  // Seed initial templates if this is the first launch
  await seedTemplatesIfNeeded();

  // Remove the Help menu from the default menu bar
  const defaultMenu = Menu.getApplicationMenu();
  if (defaultMenu) {
    const filtered = defaultMenu.items.filter((item) => item.role !== 'help');
    Menu.setApplicationMenu(Menu.buildFromTemplate(
      filtered.map((item) => ({
        role: item.role as any,
        label: item.label,
        submenu: item.submenu as any,
      }))
    ));
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
