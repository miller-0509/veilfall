/**
 * VEILFALL — Electron shell.
 *
 * The Remix app is built as a static SPA (`ssr: false`), so the desktop build
 * only needs to serve `build/client` and point a BrowserWindow at it. Serving
 * over loopback HTTP (instead of `loadFile`) keeps Vite's absolute asset paths
 * and client-side routing working without extra configuration.
 *
 * Usage:
 *   npm run desktop       build + open the packaged-style app
 *   npm run desktop:dev   open against the running dev server (port 8080)
 *   electron electron/main.cjs --smoke   boot, verify, then quit
 *
 * The shell always loads `/play`. The web root (`/`) is the installer landing
 * page; the game route refuses to mount outside Electron.
 */

const { app, BrowserWindow, Menu, shell } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const isProd = process.argv.includes('--prod') || app.isPackaged;
const isSmoke = process.argv.includes('--smoke');
const screenshotArg = process.argv.find((arg) => arg.startsWith('--screenshot='));
const screenshotPath = screenshotArg ? screenshotArg.slice('--screenshot='.length) : null;
const devUrl = process.env.VEILFALL_URL || 'http://localhost:8080';
const playPath = '/play';

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.wav': 'audio/wav'
};

/**
 * Minimal static file server with SPA fallback. Returns the bound port.
 */
function serveClient(clientDir) {
    return new Promise((resolve, reject) => {
        const server = http.createServer((request, response) => {
            const requestPath = decodeURIComponent((request.url || '/').split('?')[0]);

            let filePath = path.join(clientDir, requestPath);

            // Never escape the build directory.
            if (!filePath.startsWith(clientDir)) {
                response.writeHead(403);
                response.end('Forbidden');
                return;
            }

            if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
                filePath = path.join(clientDir, 'index.html');
            }

            fs.readFile(filePath, (error, data) => {
                if (error) {
                    response.writeHead(404);
                    response.end('Not found');
                    return;
                }

                response.writeHead(200, {
                    'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
                    'Cache-Control': filePath.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable'
                });
                response.end(data);
            });
        });

        server.on('error', reject);
        server.listen(0, '127.0.0.1', () => {
            resolve({ server, port: server.address().port });
        });
    });
}

async function createWindow() {
    Menu.setApplicationMenu(null);

    const window = new BrowserWindow({
        width: 1280,
        height: 760,
        minWidth: 880,
        minHeight: 560,
        backgroundColor: '#060409',
        title: 'VEILFALL',
        autoHideMenuBar: true,
        show: !isSmoke,
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            backgroundThrottling: false
        }
    });

    window.setMenuBarVisibility(false);

    if (screenshotPath) {
        // Make the capture deterministic: nobody can click through and start
        // a run while the menu is being photographed.
        window.setFocusable(false);
        window.setIgnoreMouseEvents(true);

        window.webContents.on('did-finish-load', async () => {
            // Let Boot, the preloader and the menu settle.
            await new Promise((resolve) => setTimeout(resolve, 4300));

            try {
                const image = await window.webContents.capturePage();
                fs.writeFileSync(screenshotPath, image.toPNG());
                console.log('VEILFALL_SCREENSHOT_SAVED', screenshotPath);
                app.exit(0);
            } catch (error) {
                console.error('VEILFALL_SCREENSHOT_FAILED', error);
                app.exit(1);
            }
        });
    }

    if (isSmoke) {
        window.webContents.on('did-finish-load', () => {
            console.log('VEILFALL_DESKTOP_READY');
            setTimeout(() => app.quit(), 600);
        });

        window.webContents.on('did-fail-load', (_event, code, description) => {
            console.error('VEILFALL_DESKTOP_FAILED', code, description);
            app.exit(1);
        });
    }

    // Keep navigation inside the app; open real links in the OS browser.
    window.webContents.setWindowOpenHandler(({ url }) => {
        void shell.openExternal(url);
        return { action: 'deny' };
    });

    if (isProd) {
        const clientDir = path.join(__dirname, '..', 'build', 'client');
        const { port } = await serveClient(clientDir);
        await window.loadURL(`http://127.0.0.1:${port}${playPath}`);
    } else {
        await window.loadURL(`${devUrl.replace(/\/$/, '')}${playPath}`);
    }

    return window;
}

const singleInstance = app.requestSingleInstanceLock();

if (!singleInstance) {
    app.quit();
} else {
    app.on('second-instance', () => {
        const [window] = BrowserWindow.getAllWindows();

        if (window) {
            if (window.isMinimized()) {
                window.restore();
            }
            window.focus();
        }
    });

    app.whenReady().then(async () => {
        await createWindow();

        app.on('activate', async () => {
            if (BrowserWindow.getAllWindows().length === 0) {
                await createWindow();
            }
        });
    });

    app.on('window-all-closed', () => {
        if (process.platform !== 'darwin') {
            app.quit();
        }
    });
}
