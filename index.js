const { app, BrowserWindow } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextBridge: true
    }
  });

  const targetPath = path.join(__dirname, 'dist/mount-washington-weather/browser/index.html');
  console.log('Attempting to load local app from:', targetPath);

  // Load the file natively
  mainWindow.loadFile(targetPath).catch((err) => {
    console.error('Failed to load index.html file path:', err);
  });

  //mainWindow.webContents.openDevTools();

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.on('ready', createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });