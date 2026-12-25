import * as React from "react"
import { useLayoutEffect, useRef, useState } from "react"
import { motion, MotionValue, useScroll, useTransform } from "framer-motion"
import { useInView } from "./Reveal"

/**
 * Animations « faites main » du site, pensées pour une maison de campagne plutôt que pour une appli :
 * volets en bois qui s'ouvrent sur les photos, titres qui montent ligne par ligne comme dans un magazine,
 * chiffres en compteur mécanique, trait d'encre sous un mot, citation qui s'éclaire au défilement.
 * Les styles sont dans src/styles.css (préfixe .m-).
 */

/** Surtitre : un petit filet se trace, puis le mot sort de derrière. */
export function Eyebrow({ text, className = "", center = false, light = false }: { text: string; className?: string; center?: boolean; light?: boolean }) {
    const [ref, inView] = useInView<HTMLParagraphElement>(0.4)
    return (
        <p ref={ref} className={"eyebrow m-eb" + (inView ? " in" : "") + (center ? " m-eb-center" : "") + (light ? " pale-text" : "") + (className ? " " + className : "")}>
            <span className="m-eb-rule" aria-hidden="true" />
            <span className="m-mask"><span className="m-eb-text">{text}</span></span>
            {center ? <span className="m-eb-rule m-eb-rule-r" aria-hidden="true" /> : null}
        </p>
    )
}

/**
 * Titre qui monte ligne par ligne derrière un cache. Les mots d'une même ligne partent ensemble.
 * mark : morceau du texte souligné d'un trait d'encre dessiné à la main.
 */
export function Lines({ text, as = "h2", className = "", delay = 0, mark, style }: { text: string; as?: any; className?: string; delay?: number; mark?: string; style?: React.CSSProperties }) {
    const [ref, inView] = useInView<HTMLElement>(0.25)
    const words = text.split(" ")
    const [rows, setRows] = useState<number[]>(() => words.map(() => 0))
    const markWords = new Set<number>()
    if (mark) {
        const mw = mark.split(" ")
        for (let i = 0; i + mw.length <= words.length; i++) {
            if (mw.every((m, j) => words[i + j].replace(/\*/g, "").replace(/[,.;:!?]$/, "") === m)) { mw.forEach((_, j) => markWords.add(i + j)); break }
        }
    }
    useLayoutEffect(() => {
        const el = ref.current
        if (!el) return
        const measure = () => {
            const spans = Array.from(el.querySelectorAll<HTMLElement>(".m-w"))
            let row = -1, last = -1e9
            const r = spans.map((s) => { const t = s.offsetTop; if (t > last + 4) { row++; last = t } return row })
            setRows((o) => (o.join() === r.join() ? o : r))
        }
        measure()
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        if ((document as any).fonts && (document as any).fonts.ready) (document as any).fonts.ready.then(measure)
        return () => ro.disconnect()
    }, [text])
    const Tag = as
    let markIndex = 0
    return (
        <Tag ref={ref} className={"m-lines" + (inView ? " in" : "") + (className ? " " + className : "")} aria-label={text.replace(/\*/g, "")} style={style}>
            {words.map((w, i) => {
                const isMark = markWords.has(i)
                const d = delay + rows[i] * 0.11
                const md = delay + 0.55 + (isMark ? markIndex++ * 0.18 : 0)
                return (
                    <React.Fragment key={i}>
                        <span className="m-w" aria-hidden="true">
                            <span className={"m-w-in" + (isMark ? " m-ink" : "") + (/^\*.*\*[,.;:!?]?$/.test(w) ? " accent" : "")} style={{ transitionDelay: d.toFixed(2) + "s" + (isMark ? ", " + d.toFixed(2) + "s, " + md.toFixed(2) + "s" : "") }}>{w.replace(/\*/g, "")}</span>
                        </span>
                        {i < words.length - 1 ? " " : null}
                    </React.Fragment>
                )
            })}
        </Tag>
    )
}

/** Paragraphe qui entre doucement, en léger décalé, sans flou. */
export function Para({ children, className = "", delay = 0.2, as = "p", ...rest }: { children: React.ReactNode; className?: string; delay?: number; as?: any; [k: string]: any }) {
    const [ref, inView] = useInView<HTMLElement>(0.2)
    const Tag = as
    return <Tag ref={ref} className={"m-para" + (inView ? " in" : "") + (className ? " " + className : "")} style={{ transitionDelay: inView ? undefined : delay + "s", ["--pd" as any]: delay + "s" }} {...rest}>{children}</Tag>
}

/** Photo derrière deux volets en bois qui s'ouvrent quand elle arrive à l'écran. */
export function Volets({ children, className = "", style, delay = 0, as = "div", ...rest }: { children: React.ReactNode; className?: string; style?: React.CSSProperties; delay?: number; as?: any; [k: string]: any }) {
    const [ref, inView] = useInView<HTMLElement>(0.25)
    const Tag = as
    return (
        <Tag ref={ref} className={"m-volets" + (inView ? " in" : "") + (className ? " " + className : "")} style={{ ...style, ["--vd" as any]: delay + "s" }} {...rest}>
            <span className="m-volets-scene">{children}</span>
            <span className="m-volet m-volet-l" aria-hidden="true"><span className="m-volet-z" /></span>
            <span className="m-volet m-volet-r" aria-hidden="true"><span className="m-volet-z" /></span>
        </Tag>
    )
}

/** Chiffre en compteur mécanique : chaque chiffre tourne avant de s'arrêter. Le reste du texte (h, min) apparaît ensuite. */
export function Counter({ value, className = "", delay = 0 }: { value: string | number; className?: string; delay?: number }) {
    const [ref, inView] = useInView<HTMLSpanElement>(0.5)
    const chars = Array.from(String(value))
    let k = 0
    return (
        <span ref={ref} className={"m-count" + (inView ? " in" : "") + (className ? " " + className : "")} aria-label={String(value)}>
            {chars.map((c, i) => {
                if (/\d/.test(c)) {
                    const d = +c
                    const idx = k++
                    return (
                        <span key={i} className="m-digit" aria-hidden="true">
                            <span className="m-digit-size">{c}</span>
                            <span className="m-digit-col" style={{ ["--to" as any]: -(10 + d) + "em", transitionDelay: (delay + idx * 0.12).toFixed(2) + "s" }}>
                                {Array.from({ length: 20 }, (_, n) => <span key={n}>{n % 10}</span>)}
                            </span>
                        </span>
                    )
                }
                return <span key={i} className="m-count-rest" aria-hidden="true" style={{ transitionDelay: (delay + 0.9).toFixed(2) + "s" }}>{c === " " ? "\u00a0" : c}</span>
            })}
        </span>
    )
}

function FillWord({ p, i, n, word }: { p: MotionValue<number>; i: number; n: number; word: string }) {
    const a = i / n
    const op = useTransform(p, [a - 0.02, a + 1.4 / n], [0.22, 1])
    return <motion.span style={{ opacity: op }}>{word} </motion.span>
}

/** Texte qui s'éclaire mot après mot pendant qu'on fait défiler, comme une phrase qu'on lit à voix basse. */
export function ScrollWords({ text, className = "", as = "p" }: { text: string; className?: string; as?: any }) {
    const ref = useRef<HTMLElement>(null)
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] })
    const words = text.split(" ")
    const Tag = motion[as as "p"] || motion.p
    return (
        <Tag ref={ref as any} className={"m-fill " + className} aria-label={text}>
            <span aria-hidden="true">{words.map((w, i) => <FillWord key={i} p={scrollYProgress} i={i} n={words.length} word={w} />)}</span>
        </Tag>
    )
}

/** Bandeau de noms de lieux qui glisse avec le défilement de la page (dans un sens puis dans l'autre). */
export function Marquee({ items, logo, reverse = false }: { items: string[]; logo?: string; reverse?: boolean }) {
    const ref = useRef<HTMLDivElement>(null)
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
    const x = useTransform(scrollYProgress, [0, 1], reverse ? ["-28%", "0%"] : ["0%", "-28%"])
    const row = items.concat(items, items)
    return (
        <div ref={ref} className="m-marquee" aria-hidden="true">
            <motion.div className="m-marquee-row" style={{ x }}>
                {row.map((t, i) => (
                    <span key={i} className={"m-marquee-item" + (i % 2 ? " m-outline" : "")}>
                        {t}
                        {logo ? <img src={logo} alt="" className="m-marquee-sep" /> : <span className="m-marquee-dot" />}
                    </span>
                ))}
            </motion.div>
        </div>
    )
}

/** Carte qui se découvre de bas en haut (cache qui remonte), photo qui se pose, textes qui suivent. */
export function Unveil({ children, className = "", delay = 0, as = "div", style, ...rest }: { children: React.ReactNode; className?: string; delay?: number; as?: any; style?: React.CSSProperties; [k: string]: any }) {
    // L'élément est entièrement caché (clip-path) au départ : le navigateur le croit alors invisible,
    // donc on surveille son parent pour savoir quand il arrive à l'écran.
    const ref = useRef<HTMLElement>(null)
    const [inView, setInView] = useState(false)
    useLayoutEffect(() => {
        const el = ref.current && ref.current.parentElement
        if (!el || inView) return
        const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { setInView(true); io.disconnect() } }, { threshold: 0.2 })
        io.observe(el)
        return () => io.disconnect()
    }, [inView])
    const Tag = as
    return (
        <Tag ref={ref} className={"m-unveil" + (inView ? " in" : "") + (className ? " " + className : "")} style={{ ...style, ["--ud" as any]: delay + "s" }} {...rest}>
            {children}
        </Tag>
    )
}

/** Icône au trait qui se dessine. */
export function DrawIcon({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
    const [ref, inView] = useInView<HTMLSpanElement>(0.5)
    useLayoutEffect(() => {
        const el = ref.current
        if (!el) return
        el.querySelectorAll("path, circle, polygon, line, rect, polyline").forEach((n) => n.setAttribute("pathLength", "1"))
    }, [])
    return <span ref={ref} className={"m-draw" + (inView ? " in" : "")} style={{ ["--dd" as any]: delay + "s" }}>{children}</span>
}

/** Liste dont les lignes arrivent une par une, avec une coche qui se trace. */
export function TickList({ items, className = "" }: { items: string[]; className?: string }) {
    const [ref, inView] = useInView<HTMLUListElement>(0.15)
    return (
        <ul ref={ref} className={"m-ticks" + (inView ? " in" : "") + (className ? " " + className : "")}>
            {items.map((t, i) => (
                <li key={i} style={{ ["--ti" as any]: (0.1 + i * 0.07).toFixed(2) + "s" }}>
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" pathLength={1} /></svg>
                    <span>{t}</span>
                </li>
            ))}
        </ul>
    )
}

/** Déplacement vertical lié au défilement (effet de profondeur), désactivé sur téléphone. */
export function Drift({ children, amount = 40, className = "", style }: { children: React.ReactNode; amount?: number; className?: string; style?: React.CSSProperties }) {
    const ref = useRef<HTMLDivElement>(null)
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
    const small = typeof window !== "undefined" && window.innerWidth < 810
    const y = useTransform(scrollYProgress, [0, 1], small ? [0, 0] : [amount, -amount])
    return <motion.div ref={ref} className={className} style={{ ...(style as any), y }}>{children}</motion.div>
}

/** Grand titre dont chaque lettre sort de derrière un cache, en cascade. */
export function Letters({ text, as = "h1", className = "", delay = 0 }: { text: string; as?: any; className?: string; delay?: number }) {
    const [ref, inView] = useInView<HTMLElement>(0.3)
    const Tag = as
    let n = 0
    return (
        <Tag ref={ref} className={"m-letters" + (inView ? " in" : "") + (className ? " " + className : "")} aria-label={text}>
            {text.split(" ").map((word, wi, arr) => (
                <React.Fragment key={wi}>
                    <span className="m-w" aria-hidden="true">
                        {Array.from(word).map((ch, ci) => <span key={ci} className="m-l" style={{ transitionDelay: (delay + n++ * 0.035).toFixed(3) + "s" }}>{ch}</span>)}
                    </span>
                    {wi < arr.length - 1 ? " " : null}
                </React.Fragment>
            ))}
        </Tag>
    )
}
