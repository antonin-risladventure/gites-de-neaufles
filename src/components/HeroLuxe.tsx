import * as React from "react"
import { useEffect, useRef, useState } from "react"

/**
 * Hero « plein écran luxe » : une grande photo plein écran qui avance très lentement,
 * les photos se relaient en fondu, titre centré élégant, les trois gîtes en bas.
 * Tout en CSS (opacité + transform) : aucun calcul au défilement.
 * Styles : préfixe .hl- dans src/styles.css.
 */

type Photo = { image: string; position?: string; label: string }
type Gite = { name: string; link: string }

const DUREE = 6500

function sized(src: string, w: number) {
    return src.replace(/\.webp$/, "-" + w + ".webp")
}

export default function HeroLuxe({ photos, gites, kicker, title, accent, text, ctaLabel, ctaLink }: {
    photos: Photo[]; gites: Gite[]; kicker: string; title: string; accent: string; text: string; ctaLabel: string; ctaLink: string
}) {
    const rootRef = useRef<HTMLElement>(null)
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

    // Diaporama : on ne charge que la photo suivante, juste avant d'en avoir besoin.
    useEffect(() => {
        const next = (i + 1) % photos.length
        setLoaded((o) => (o.has(next) ? o : new Set([...o, next])))
        if (!ready || !visible || photos.length < 2) return
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        const t = setTimeout(() => setI(next), DUREE)
        return () => clearTimeout(t)
    }, [ready, visible, i, photos.length])

    const words = title.split(" ")
    return (
        <section ref={rootRef} className={"hl" + (ready ? " in" : "")} aria-label="Bienvenue aux Gîtes de Neaufles">
            {photos.map((p, k) => (
                <div key={k} className={"hl-slide" + (k === i ? " on" : "") + (k % 2 ? " hl-alt" : "")} aria-hidden="true">
                    {loaded.has(k) ? (
                        <img
                            src={sized(p.image, 2048)}
                            srcSet={sized(p.image, 1024) + " 1024w, " + sized(p.image, 2048) + " 2048w"}
                            sizes="(max-width: 809px) 60vw, 100vw"
                            alt=""
                            style={{ objectPosition: p.position || "50% 50%" }}
                            decoding={k === 0 ? "sync" : "async"}
                            {...({ fetchpriority: k === 0 ? "high" : "low" } as any)}
                        />
                    ) : null}
                </div>
            ))}
            <div className="hl-voile" aria-hidden="true" />

            <div className="hl-centre">
                <span className="hl-kicker"><span className="hl-trait" />{kicker}<span className="hl-trait" /></span>
                <h1 className="hl-titre" aria-label={title + " " + accent}>
                    <span className="hl-ligne" aria-hidden="true">
                        {words.map((w, k) => <span key={k} className="hl-mot"><span style={{ transitionDelay: (0.35 + k * 0.08) + "s" }}>{w}</span></span>)}
                    </span>
                    <span className="hl-ligne" aria-hidden="true">
                        <span className="hl-mot"><span className="accent" style={{ transitionDelay: (0.4 + words.length * 0.08) + "s" }}>{accent}</span></span>
                    </span>
                </h1>
                <p className="hl-chapo">{text}</p>
                <a className="hl-cta" href={ctaLink}>
                    <span className="hl-cta-fond" aria-hidden="true" />
                    <span className="hl-cta-texte">{ctaLabel}</span>
                </a>
            </div>

            <div className="hl-bas">
                <span className="hl-legende" aria-hidden="true">
                    <span className="hl-legende-num">{String(i + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}</span>
                    <span key={i} className="hl-legende-nom">{photos[i].label}</span>
                </span>
                <nav className="hl-gites" aria-label="Nos trois gîtes">
                    {gites.map((g, k) => (
                        <React.Fragment key={k}>
                            {k > 0 ? <span className="hl-point" aria-hidden="true">·</span> : null}
                            <a href={g.link} className="hl-gite">{g.name}</a>
                        </React.Fragment>
                    ))}
                </nav>
                <span className="hl-defiler" aria-hidden="true"><span className="hl-defiler-trait" />Défiler</span>
            </div>
        </section>
    )
}
