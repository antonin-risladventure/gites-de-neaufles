import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { Stamp } from "./Editorial"

/**
 * Hero « Le cadre » : une grande photo encadrée qui s'ouvre au chargement, un titre géant
 * qui monte ligne par ligne, et les photos qui se relaient doucement.
 * Survoler un gîte affiche sa photo. Tout est en CSS (opacité + transform) : aucun calcul au défilement.
 * Styles : préfixe .hc- dans src/styles.css.
 */

type Scene = { image: string; position?: string; label: string }
type Gite = { name: string; link: string; image: string }

const DUREE = 5600

function sized(src: string, w: number) {
    return src.replace(/\.webp$/, "-" + w + ".webp")
}

export default function HeroCadre({ scenes, gites, kicker, caption, title, accent, text, ctaLabel, ctaLink, logo }: {
    scenes: Scene[]; gites: Gite[]; kicker: string; caption: string; title: string; accent: string; text: string; ctaLabel: string; ctaLink: string; logo?: string
}) {
    const rootRef = useRef<HTMLElement>(null)
    const [ready, setReady] = useState(false)
    const [i, setI] = useState(0)
    const [hover, setHover] = useState<number | null>(null)
    const [visible, setVisible] = useState(true)
    const all = scenes.concat(gites.map((g) => ({ image: g.image, label: g.name, position: "50% 50%" })))
    const shown = hover !== null ? scenes.length + hover : i
    // On ne charge que la photo affichée et la suivante (et celles déjà vues) : pas 7 grandes photos d'un coup.
    const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]))
    useEffect(() => {
        const next = (i + 1) % scenes.length
        setLoaded((o) => (o.has(shown) && o.has(next) ? o : new Set([...o, shown, next])))
    }, [shown, i, scenes.length])

    // Attend la fin de l'intro au pinceau avant l'entrée en scène.
    useEffect(() => {
        const go = () => requestAnimationFrame(() => setReady(true))
        if ((window as any).__gdnIntroActive) {
            window.addEventListener("gdn:intro-done", go, { once: true })
            const safety = setTimeout(go, 6500)
            return () => { window.removeEventListener("gdn:intro-done", go); clearTimeout(safety) }
        }
        const t = setTimeout(go, 60)
        return () => clearTimeout(t)
    }, [])

    // Le diaporama ne tourne que si le hero est à l'écran.
    useEffect(() => {
        const el = rootRef.current
        if (!el) return
        const io = new IntersectionObserver((e) => setVisible(e[0].isIntersecting), { threshold: 0.05 })
        io.observe(el)
        return () => io.disconnect()
    }, [])

    useEffect(() => {
        if (!ready || !visible || hover !== null || scenes.length < 2) return
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        const t = setTimeout(() => setI((v) => (v + 1) % scenes.length), DUREE)
        return () => clearTimeout(t)
    }, [ready, visible, hover, i, scenes.length])

    const words = title.split(" ")
    return (
        <section ref={rootRef} className={"hc" + (ready ? " in" : "")} aria-label="Bienvenue aux Gîtes de Neaufles">
            <div className="hc-cadre">
                {all.map((s, k) => (
                    <div key={k} className={"hc-slide" + (k === shown ? " on" : "")} aria-hidden={k !== shown}>
                        {loaded.has(k) ? <img
                            src={sized(s.image, 2048)}
                            srcSet={sized(s.image, 1024) + " 1024w, " + sized(s.image, 2048) + " 2048w"}
                            sizes="(max-width: 809px) 60vw, 100vw"
                            alt=""
                            style={{ objectPosition: s.position || "50% 50%" }}
                            loading="eager"
                            decoding={k === 0 ? "sync" : "async"}
                            {...({ fetchpriority: k === 0 ? "high" : "low" } as any)}
                        /> : null}
                    </div>
                ))}
                <div className="hc-voile" aria-hidden="true" />

                <div className="hc-haut">
                    <span className="hc-mono">{caption}</span>
                    <span className="hc-mono hc-compte" aria-hidden="true">
                        {String((shown % all.length) + 1).padStart(2, "0")} — {all[shown].label}
                    </span>
                </div>

                <div className="hc-texte">
                    <span className="hc-mono hc-kicker"><span className="hc-trait" />{kicker}</span>
                    <h1 className="hc-titre" aria-label={title + " " + accent}>
                        <span className="hc-ligne" aria-hidden="true">
                            {words.map((w, k) => <span key={k} className="hc-mot"><span style={{ transitionDelay: (0.25 + k * 0.07) + "s" }}>{w}</span></span>)}
                        </span>
                        <span className="hc-ligne" aria-hidden="true">
                            <span className="hc-mot"><span className="accent" style={{ transitionDelay: (0.3 + words.length * 0.07) + "s" }}>{accent}</span></span>
                        </span>
                    </h1>
                    <p className="hc-chapo">{text}</p>
                    <a className="hc-cta" href={ctaLink}>
                        <span>{ctaLabel}</span>
                        <span className="hc-cta-rond" aria-hidden="true">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14" /><path d="m6 13 6 6 6-6" /></svg>
                        </span>
                    </a>
                </div>

                <nav className="hc-gites" aria-label="Nos trois gîtes">
                    {gites.map((g, k) => (
                        <a key={k} href={g.link} className="hc-gite" onMouseEnter={() => setHover(k)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(k)} onBlur={() => setHover(null)} style={{ transitionDelay: (0.9 + k * 0.08) + "s" }}>
                            <span className="hc-gite-img"><img src={sized(g.image, 512)} alt="" loading="lazy" decoding="async" /></span>
                            <span className="hc-gite-nom">{g.name}</span>
                            <span className="hc-gite-num" aria-hidden="true">0{k + 1}</span>
                        </a>
                    ))}
                </nav>

                <div className="hc-barres" aria-hidden="true">
                    {scenes.map((_, k) => (
                        <span key={k} className={"hc-barre" + (k === i && hover === null ? " on" : "") + (k < i ? " vu" : "")}>
                            <span key={k === i ? "a" + i : "b"} style={{ animationDuration: DUREE + "ms", animationPlayState: ready && visible ? "running" : "paused" }} />
                        </span>
                    ))}
                </div>
            </div>
            <Stamp className="hc-stamp" text="TROIS GÎTES · TROIS PISCINES COUVERTES · NORMANDIE · " logo={logo} size={148} />
        </section>
    )
}
