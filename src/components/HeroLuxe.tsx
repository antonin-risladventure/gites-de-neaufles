import * as React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

/**
 * Hero « plein écran luxe » avec l'intro intégrée.
 *
 * Intro (une fois par visite) : écran beige, le logo (le toit) apparaît et « GÎTES DE NEAUFLES »
 * s'écrit lettre par lettre dans la typo du site (« Gîtes de » en grasse, « Neaufles » en italique). Puis le beige se lève comme un rideau
 * et dévoile la photo du menhir : le logo ne bouge pas, il passe simplement du brun au blanc.
 * Visites suivantes : on arrive directement sur le hero.
 *
 * Tout en CSS (opacité, transform, clip-path) : aucun calcul au défilement.
 * Styles : préfixe .hl- dans src/styles.css.
 */

type Gite = { name: string; link: string }

function sized(src: string, w: number) {
    return src.replace(/\.webp$/, "-" + w + ".webp")
}

type Phase = "intro" | "rideau" | "in"

// Décidé une seule fois par chargement de page (et une fois par visite grâce à sessionStorage).
let jouerIntro: boolean | null = null
function doitJouerIntro(): boolean {
    if (jouerIntro !== null) return jouerIntro
    let played = false
    try { played = !!sessionStorage.getItem("gdn-intro"); sessionStorage.setItem("gdn-intro", "1") } catch (e) {}
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    jouerIntro = !played && !reduce
    return jouerIntro
}

export default function HeroLuxe({ photo, position, legend, logo, brand, kicker, text, gites, ctaLabel, ctaLink }: {
    photo: string; position?: string; legend: string; logo: string; brand: string; kicker: string; text: string; gites: Gite[]; ctaLabel: string; ctaLink: string
}) {
    const rootRef = useRef<HTMLElement>(null)
    const [phase, setPhase] = useState<Phase>("in")
    const [intro, setIntro] = useState(false)
    const [shown, setShown] = useState(false)

    // Décision avant le premier affichage : intro ou arrivée directe.
    useLayoutEffect(() => {
        if (!doitJouerIntro()) {
            const t = setTimeout(() => setShown(true), 40)
            return () => clearTimeout(t)
        }
        setIntro(true)
        setPhase("intro")
        const html = document.documentElement
        html.style.overflow = "hidden"
        window.scrollTo(0, 0)
        const timers: any[] = []
        // Les lettres s'écrivent dès que la police est prête (ou au bout d'1 s au pire).
        const start = () => {
            setShown(true)
            timers.push(setTimeout(() => setPhase("rideau"), 2100))
            timers.push(setTimeout(() => { setPhase("in"); html.style.overflow = "" }, 3300))
            timers.push(setTimeout(() => { setIntro(false); jouerIntro = false }, 3500))
        }
        const fonts: any = (document as any).fonts
        let started = false
        const go = () => { if (!started) { started = true; start() } }
        const fallback = setTimeout(go, 1000)
        if (fonts && fonts.load) Promise.all([fonts.load("800 40px 'Bricolage Grotesque'"), fonts.load("italic 40px 'Instrument Serif'")]).then(go).catch(go)
        return () => { clearTimeout(fallback); timers.forEach(clearTimeout); html.style.overflow = "" }
    }, [])

    const letters = (s: string, offset: number) =>
        Array.from(s).map((c, k) => (
            <span key={k} className="hl-l" style={{ transitionDelay: (offset + k * 0.055).toFixed(3) + "s" }}>{c === " " ? "\u00a0" : c}</span>
        ))

    const words = brand.split(" ")
    // « Gîtes de » sur la première ligne, « Neaufles » sur la deuxième (téléphone) ; une seule ligne sur grand écran.
    const first = words.slice(0, -1).join(" ")
    const last = words[words.length - 1]

    return (
        <section ref={rootRef} className={"hl hl-" + phase + (shown ? " in" : "") + (intro ? " hl-avec-intro" : "")} aria-label="Bienvenue aux Gîtes de Neaufles">
            <div className="hl-photo" aria-hidden="true">
                <img
                    src={sized(photo, 2048)}
                    srcSet={sized(photo, 1024) + " 1024w, " + sized(photo, 2048) + " 1280w"}
                    sizes="100vw"
                    alt=""
                    style={{ objectPosition: position || "50% 50%" }}
                    decoding="sync"
                    {...({ fetchpriority: "high" } as any)}
                />
            </div>
            <div className="hl-voile" aria-hidden="true" />
            {intro ? <div className="hl-store" aria-hidden="true" /> : null}

            <div className="hl-centre">
                <img className="hl-logo" src={logo} alt="" />
                <h1 className="hl-marque" aria-label={brand}>
                    <span className="hl-marque-l1 logo-txt-g" aria-hidden="true">{letters(first, 0.35)}</span>
                    <span className="hl-espace" aria-hidden="true"> </span>
                    <span className="hl-marque-l2 logo-txt-i" aria-hidden="true">{letters(last, 0.35 + (first.length + 1) * 0.055)}</span>
                </h1>
                <span className="hl-filet" aria-hidden="true" />
                <span className="hl-kicker">{kicker}</span>
                <p className="hl-chapo">{text}</p>
                <a className="hl-cta" href={ctaLink}>
                    <span className="hl-cta-fond" aria-hidden="true" />
                    <span className="hl-cta-texte">{ctaLabel}</span>
                </a>
            </div>

            <div className="hl-bas">
                <span className="hl-legende">{legend}</span>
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
