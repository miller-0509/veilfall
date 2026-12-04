import type { LinksFunction, MetaFunction } from '@remix-run/node';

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
        { title: 'VEILFALL — Descargar para Windows' },
        {
            name: 'description',
            content: 'Descarga VEILFALL, el platformer de fantasía oscura para Windows. El juego se ejecuta como aplicación de escritorio.'
        }
    ];
};

const INSTALLER =
    'https://github.com/miller-0509/veilfall/releases/latest/download/veilfall-setup.exe';

export default function Index() {
    return (
        <main className="site">
            <div className="site-frame" aria-hidden="true" />

            <div className="site-inner">
                <header className="site-top">
                    <span className="brand-main">VEILFALL</span>
                    <span className="site-version">v0.1.0 · Windows</span>
                </header>

                <div className="site-main">
                    <section className="site-hero">
                        <p className="site-kicker">El velo es fino</p>
                        <h1 className="site-title">VEILFALL</h1>
                        <p className="site-lead">
                            Un platformer de fantasía oscura sobre un mundo neón que se apaga. Desciende al
                            Sector I, esquiva a los espectros y alcanza la puerta antes de que la oscuridad
                            cobre su precio.
                        </p>

                        <div className="site-actions">
                            <a className="site-download" href={INSTALLER} download>
                                <span className="site-download-main">
                                    <span className="site-download-arrow" aria-hidden="true">
                                        ↓
                                    </span>
                                    Descargar para Windows
                                </span>
                                <span className="site-download-sub">Instalador · 79 MB</span>
                            </a>

                            <p className="site-note">Windows 10 / 11 · 64 bits · sin dependencias extra</p>
                        </div>

                        <ul className="site-features">
                            <li>
                                <strong>5 espectros</strong> patrullando el Sector I
                            </li>
                            <li>
                                <strong>14 fragmentos</strong> y rangos de la S a la D
                            </li>
                            <li>
                                <strong>Arte y audio</strong> generados en tiempo real
                            </li>
                        </ul>
                    </section>

                    <figure className="site-preview">
                        <div className="site-preview-frame">
                            <img
                                src="/media/preview.png"
                                alt="Menú principal de VEILFALL con tipografía de fantasía oscura"
                                width={1272}
                                height={720}
                                loading="eager"
                            />
                        </div>
                        <figcaption>
                            El juego completo se ejecuta como aplicación de escritorio.
                        </figcaption>
                    </figure>
                </div>

                <footer className="site-footer">
                    <span>© 2026 VEILFALL</span>
                    <span>No hay versión jugable en el navegador.</span>
                </footer>
            </div>
        </main>
    );
}
