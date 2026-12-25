import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { Stamp } from "./Editorial"

/**
 * Hero « Le mot » : NEAUFLES en lettres géantes sur toute la largeur, avec les photos des gîtes
 * qui défilent à l'intérieur des lettres. Dessous, le texte d'accueil et les trois gîtes en cartes
 * posées en éventail, qui s'ouvrent au survol.
 * Animations uniquement en opacité / transform (CSS) : aucun calcul au défilement.
 * Styles : préfixe .hm- dans src/styles.css.
 */

type Gite = { name: string; link: string; image: string; tagline?: string }

const DUREE = 4800

function sized(src: string, w: number) {
    return src.replace(/\.webp$/, "-" + w + ".webp")
}

export default function HeroMot({ word, photos, gites, kicker, caption, title, accent, text, ctaLabel, ctaLink, logo }: {
    word: string; photos: string[]; gites: Gite[]; kicker: string; caption: string; title: string; accent: string; text: string; ctaLabel: string; ctaLink: string; logo?: string
}) {
    const rootRef = useRef<HTMLElement>(null)
    const motRef = useRef<HTMLDivElement>(null)
    // Le mot remplit toute la largeur, quelle que soit la taille de l'écran (mesuré une fois, puis au redimensionnement).
    const [fs, setFs] = useState<number | null>(null)
    useEffect(() => {
        const el = motRef.current
        const box = el && el.parentElement
        if (!el || !box) return
        const fit = () => {
            const probe = el.querySelector<HTMLElement>(".hm-plein")
            if (!probe) return
            const cur = parseFloat(getComputedStyle(el).fontSize) || 100
            const w = probe.getBoundingClientRect().width
            const target = box.clientWidth
            if (w > 0) setFs((o) => { const n = Math.round(cur * (target / w) * 10) / 10; return o && Math.abs(o - n) < 0.5 ? o : n })
        }
        fit()
        const fonts: any = (document as any).fonts
        if (fonts && fonts.ready) fonts.ready.then(fit)
        const ro = new ResizeObserver(fit)
        ro.observe(box)
        return () => ro.disconnect()
    }, [])
    const [ready, setReady] = useState(false)
    const [i, setI] = useState(0)
    const [visible, setVisible] = useState(true)
    const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]))

    // Attend la fin de l'intro au pinceau avant l'entrée en scène.
    useEffect(() => {
        const go = () => setReady(true)
        if ((window as any).__gdnIntroActive) {
            window.addEventListener("gdn:intro-done", go, { once: true })
            const safety = setTimeout(go, 6000)
            return () => { window.removeEventListener("gdn:intro-done", go); clearTimeout(safety) }
        }
        const t = setTimeout(go, 80)
        return () => clearTimeout(t)
    }, [])

    useEffect(() => {
        const el = rootRef.current
        if (!el) return
        const io = new IntersectionObserver((e) => setVisible(e[0].isIntersecting), { threshold: 0.05 })
        io.observe(el)
        return () => io.disconnect()
    }, [])

    // Diaporama dans les lettres : on précharge seulement la photo suivante.
    useEffect(() => {
        const next = (i + 1) % photos.length
        setLoaded((o) => (o.has(next) ? o : new Set([...o, next])))
        if (!ready || !visible || photos.length < 2) return
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        const t = setTimeout(() => setI(next), DUREE)
        return () => clearTimeout(t)
    }, [ready, visible, i, photos.length])

    return (
        <section ref={rootRef} className={"hm" + (ready ? " in" : "")} aria-label="Bienvenue aux Gîtes de Neaufles">
            <div className="hm-haut">
                <span className="hm-mono">{caption}</span>
                <span className="hm-mono hm-centre">{kicker}</span>
                <span className="hm-mono hm-droite">1h45 de Paris</span>
            </div>

            <div className="hm-mot-wrap">
                <p className="hm-avant"><span>{title}</span> <span className="accent">{accent}</span></p>
                <div ref={motRef} className="hm-mot" aria-label={word} role="img" style={fs ? { fontSize: fs + "px" } : undefined}>
                    {/* Une couche par photo, chacune découpée par les lettres ; on change de photo en fondu. */}
                    {photos.map((p, k) => (
                        <span key={k} className={"hm-calque" + (k === i ? " on" : "")} aria-hidden="true"
                            style={loaded.has(k) ? { backgroundImage: "url(" + sized(p, 2048) + ")" } : undefined}>
                            {word}
                        </span>
                    ))}
                    {/* Version pleine couleur, visible le temps que la première photo arrive. */}
                    <span className="hm-calque hm-plein" aria-hidden="true">
                        {word}
                    </span>
                </div>
                <Stamp className="hm-stamp" text="TROIS GÎTES · TROIS PISCINES COUVERTES · NORMANDIE · " logo={logo} size={140} />
            </div>

            <div className="hm-bas">
                <div className="hm-texte">
                    <p className="hm-chapo">{text}</p>
                    <a className="hm-cta" href={ctaLink}>
                        <span>{ctaLabel}</span>
                        <span className="hm-cta-rond" aria-hidden="true">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14" /><path d="m6 13 6 6 6-6" /></svg>
                        </span>
                    </a>
                </div>
                <nav className="hm-cartes" aria-label="Nos trois gîtes">
                    {gites.map((g, k) => (
                        <a key={k} href={g.link} className={"hm-carte hm-carte-" + k}>
                            <span className="hm-carte-img"><img src={sized(g.image, 512)} srcSet={sized(g.image, 512) + " 512w, " + sized(g.image, 1024) + " 1024w"} sizes="240px" alt="" decoding="async" /></span>
                            <span className="hm-carte-nom">{g.name}</span>
                            <span className="hm-carte-num" aria-hidden="true">0{k + 1}</span>
                        </a>
                    ))}
                </nav>
            </div>
        </section>
    )
}
