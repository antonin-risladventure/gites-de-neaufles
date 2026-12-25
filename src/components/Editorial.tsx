import * as React from "react"
import { useLayoutEffect, useRef, useState } from "react"
import { motion, useScroll, useSpring, useTransform } from "framer-motion"
import { useInView } from "./Reveal"
import { Counter } from "./Motion"

/**
 * Pièces de mise en page « magazine » : tampon rond qui tourne, grande phrase avec photos incrustées
 * entre les mots, galerie des gîtes qui défile à l'horizontale pendant qu'on descend.
 * Styles : préfixe .ed- en fin de src/styles.css.
 */

/** Tampon rond : texte en cercle qui tourne doucement, et plus vite quand on fait défiler. */
export function Stamp({ text, logo, size = 150, className = "", dark = false }: { text: string; logo?: string; size?: number; className?: string; dark?: boolean }) {
    const ref = useRef<HTMLDivElement>(null)
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
    const rot = useTransform(scrollYProgress, [0, 1], [-90, 200])
    const id = useRef("st" + Math.random().toString(36).slice(2, 8)).current
    return (
        <div ref={ref} className={"ed-stamp" + (dark ? " ed-stamp-dark" : "") + (className ? " " + className : "")} style={{ width: size, height: size }} aria-hidden="true">
            <motion.svg viewBox="0 0 200 200" style={{ rotate: rot }}>
                <defs><path id={id} d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" /></defs>
                <text><textPath href={"#" + id} startOffset="0" textLength={486} lengthAdjust="spacing">{text}</textPath></text>
            </motion.svg>
            <span className="ed-stamp-core">{logo ? <img src={logo} alt="" /> : null}</span>
        </div>
    )
}

type Token = string | { img: string; shape?: "pill" | "arch" | "circle"; alt?: string }

/** Grande phrase dont les mots montent ligne par ligne, avec de petites photos qui s'ouvrent entre les mots. */
export function Statement({ parts, className = "", as = "h2" }: { parts: Token[]; className?: string; as?: any }) {
    const [ref, inView] = useInView<HTMLElement>(0.25)
    const tokens: ({ t: "w"; v: string } | { t: "i"; v: Exclude<Token, string> })[] = []
    parts.forEach((p) => {
        if (typeof p === "string") p.split(" ").filter(Boolean).forEach((w) => tokens.push({ t: "w", v: w }))
        else tokens.push({ t: "i", v: p })
    })
    const [rows, setRows] = useState<number[]>(() => tokens.map(() => 0))
    useLayoutEffect(() => {
        const el = ref.current
        if (!el) return
        const measure = () => {
            const spans = Array.from(el.querySelectorAll<HTMLElement>(":scope > .ed-tok"))
            let row = -1, last = -1e9
            const r = spans.map((s) => { const t = s.offsetTop + s.offsetHeight / 2; if (t > last + 10) { row++; last = t } return row })
            setRows((o) => (o.join() === r.join() ? o : r))
        }
        measure()
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        if ((document as any).fonts && (document as any).fonts.ready) (document as any).fonts.ready.then(measure)
        return () => ro.disconnect()
    }, [])
    const Tag = as
    const label = parts.map((p) => (typeof p === "string" ? p : "")).join(" ").replace(/\*/g, "").replace(/\s+/g, " ").trim()
    return (
        <Tag ref={ref} className={"ed-statement" + (inView ? " in" : "") + (className ? " " + className : "")} aria-label={label}>
            {tokens.map((tk, i) => {
                const d = (rows[i] || 0) * 0.12
                if (tk.t === "i") {
                    return (
                        <React.Fragment key={i}>
                            <span className={"ed-tok ed-pic ed-pic-" + (tk.v.shape || "pill")} aria-hidden="true" style={{ transitionDelay: (d + 0.45).toFixed(2) + "s" }}>
                                <img src={tk.v.img} alt="" loading="lazy" style={{ transitionDelay: (d + 0.45).toFixed(2) + "s" }} />
                            </span>{" "}
                        </React.Fragment>
                    )
                }
                const accent = /^\*.*\*[,.;:!?]?$/.test(tk.v)
                return (
                    <React.Fragment key={i}>
                        <span className="ed-tok m-w" aria-hidden="true">
                            <span className={"m-w-in" + (accent ? " accent" : "")} style={{ transitionDelay: d.toFixed(2) + "s" }}>{tk.v.replace(/\*/g, "")}</span>
                        </span>{" "}
                    </React.Fragment>
                )
            })}
        </Tag>
    )
}

type Gite = { name: string; slug: string; tagline: string; image: any; guests: number; bedrooms: number; bathrooms: number; href: string }

function src(img: any, w: number) {
    const s = typeof img === "string" ? img : (img && img.src) || ""
    return s.replace(/\.webp$/, "-" + w + ".webp")
}

function GiteCard({ g, i, n }: { g: Gite; i: number; n: number }) {
    return (
        <a className="ed-gcard" href={g.href}>
            <span className="ed-gnum" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            <span className="ed-gphoto">
                <img src={src(g.image, 1024)} srcSet={src(g.image, 1024) + " 1024w, " + src(g.image, 2048) + " 2048w"} sizes="(max-width: 809px) 90vw, 32vw" alt={"Le gîte " + g.name} loading="lazy" />
                <span className="ed-gtag">{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
            </span>
            <span className="ed-gmeta">
                <span className="ed-gname">{g.name}</span>
                <span className="ed-gline">{g.tagline}</span>
                <span className="ed-gchips">
                    <span>{g.guests} voyageurs</span>
                    <span>{g.bedrooms} chambres</span>
                    <span>{g.bathrooms} sdb</span>
                </span>
            </span>
            <span className="ed-ggo" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7" /><path d="M8 7h9v9" /></svg>
            </span>
        </a>
    )
}

/**
 * Les gîtes : sur ordi et tablette, la section se fige et les cartes défilent à l'horizontale
 * pendant qu'on descend. Sur téléphone, simple pile verticale.
 */
export function GitesHorizontal({ gites, header }: { gites: Gite[]; header: React.ReactNode }) {
    const secRef = useRef<HTMLElement>(null)
    const trackRef = useRef<HTMLDivElement>(null)
    const [dist, setDist] = useState(0)
    const [mobile, setMobile] = useState(false)
    useLayoutEffect(() => {
        const measure = () => {
            const m = window.innerWidth < 810
            setMobile(m)
            const t = trackRef.current
            if (!t || m) { setDist(0); return }
            setDist(Math.max(0, t.scrollWidth - window.innerWidth))
        }
        measure()
        const ro = new ResizeObserver(measure)
        if (trackRef.current) ro.observe(trackRef.current)
        window.addEventListener("resize", measure)
        return () => { ro.disconnect(); window.removeEventListener("resize", measure) }
    }, [mobile])
    const { scrollYProgress } = useScroll({ target: secRef, offset: ["start start", "end end"] })
    const p = useSpring(scrollYProgress, { stiffness: 160, damping: 34, mass: 0.3 })
    const x = useTransform(p, (v) => -v * dist)
    const bar = useTransform(p, [0, 1], ["0%", "100%"])

    if (mobile) {
        return (
            <section className="ed-gites ed-gites-mobile" id="gites" ref={secRef as any}>
                <div className="ed-ghead">{header}</div>
                <div className="ed-gstack">
                    {gites.map((g, i) => <GiteCard key={g.slug} g={g} i={i} n={gites.length} />)}
                </div>
            </section>
        )
    }
    return (
        <section className="ed-gites" id="gites" ref={secRef as any} style={{ height: "calc(100svh - var(--bar) + " + dist + "px)" }}>
            <div className="ed-gsticky">
                <motion.div className="ed-gtrack" ref={trackRef} style={{ x }}>
                    <div className="ed-ghead">{header}</div>
                    {gites.map((g, i) => <GiteCard key={g.slug} g={g} i={i} n={gites.length} />)}
                    <div className="ed-gend" aria-hidden="true" />
                </motion.div>
                <div className="ed-gbar" aria-hidden="true"><motion.span style={{ width: bar }} /></div>
            </div>
        </section>
    )
}

/** Grand chiffre avec son libellé, posé sur un filet. */
export function BigFigure({ value, label, delay = 0 }: { value: string; label: string; delay?: number }) {
    return (
        <div className="ed-fig">
            <span className="ed-fig-v"><Counter value={value} delay={delay} /></span>
            <span className="ed-fig-l">{label}</span>
        </div>
    )
}
