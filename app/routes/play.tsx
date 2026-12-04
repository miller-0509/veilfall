import type { LinksFunction, MetaFunction } from '@remix-run/node';
import { Link } from '@remix-run/react';
import App from '../app.client';

export const links: LinksFunction = () => {
    return [
        {
            rel: 'stylesheet',
            href: '/styles/globals.css'
        }
    ];
};

export const meta: MetaFunction = () => {
    return [
        { title: 'VEILFALL — Dark Fantasy Platformer' },
        {
            name: 'description',
            content: 'Descend into Sector I, dodge the wraiths and reach the gate.'
        }
    ];
};

const INSTALLER =
    'https://github.com/miller-0509/veilfall/releases/latest/download/veilfall-setup.exe';

/**
 * Gameplay route. The game is desktop-only: the web build shows the installer
 * page, and Electron loads this route with its own user agent.
 */
export default function Play() {
    const isDesktop = typeof navigator !== 'undefined' && /electron/i.test(navigator.userAgent);

    if (!isDesktop) {
        return (
            <main className="site gate">
                <div className="site-frame" aria-hidden="true" />

                <div className="gate-panel">
                    <p className="site-kicker">Solo escritorio</p>
                    <h1 className="gate-title">La partida vive en la app</h1>
                    <p className="site-lead">
                        VEILFALL se juega en la aplicación de escritorio. Descarga el instalador para
                        Windows y abre el juego desde tu equipo.
                    </p>

                    <a className="site-download" href={INSTALLER} download>
                        <span className="site-download-main">
                            <span className="site-download-arrow" aria-hidden="true">
                                ↓
                            </span>
                            Descargar para Windows
                        </span>
                        <span className="site-download-sub">Instalador · 79 MB</span>
                    </a>

                    <Link className="gate-back" to="/">
                        ← Volver a la página de descarga
                    </Link>
                </div>
            </main>
        );
    }

    return <App />;
}
