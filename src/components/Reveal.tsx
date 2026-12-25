import * as React from "react"
import { useEffect, useRef, useState } from "react"

/**
 * Animations d'apparition au défilement, reprises des effets Framer du site :
 * blocs qui montent en fondu (appearEffect) et titres mot par mot ou lettre par lettre avec flou (textEffect).
 */

export function useInView<T extends Element>(threshold = 0.2) {
    const ref = useRef<T>(null)
    const [inView, setInView] = useState(false)
    useEffect(() => {
        const el = ref.current
        if (!el || inView) return
        if (typeof IntersectionObserver === "undefined") { setInView(true); return }
        // Déjà visible à l'arrivée sur la page : on lance l'animation sans attendre l'observateur.
        const raf = requestAnimationFrame(() => {
            const r = el.getBoundingClientRect()
            if (r.top < window.innerHeight * 0.92 && r.bottom > 0) setInView(true)
        })
        const io = new IntersectionObserver((e) => {
            if (e[0].isIntersecting) { setInView(true); io.disconnect() }
        }, { threshold })
        io.observe(el)
        return () => { cancelAnimationFrame(raf); io.disconnect() }
    }, [inView, threshold])
    return [ref, inView] as const
}

type RevealProps = {
    as?: any
    children?: React.ReactNode
    className?: string
    style?: React.CSSProperties
    delay?: number
    duration?: number
    x?: number
    y?: number
    scale?: number
    rotate?: number
    /** Ressort avec rebond (comme les effets « spring » de Framer). */
    bounce?: boolean
    [key: string]: any
}

export function Reveal({ as = "div", children, className, style, delay = 0, duration = 1, x = 0, y = 24, scale = 1, rotate = 0, bounce, ...rest }: RevealProps) {
    const [ref, inView] = useInView<HTMLElement>(0.2)
    const Tag = as
    const vars: any = {
        "--rv-x": x + "px", "--rv-y": y + "px", "--rv-s": scale, "--rv-r": rotate + "deg",
        "--rv-d": delay + "s", "--rv-t": duration + "s",
        "--rv-ease": bounce ? "cubic-bezier(.34,1.45,.55,1)" : "cubic-bezier(.22,1,.36,1)",
    }
    return (
        <Tag ref={ref} className={"rv" + (inView ? " rv-in" : "") + (className ? " " + className : "")} style={{ ...vars, ...style }} {...rest}>
            {children}
        </Tag>
    )
}

/** Titre qui apparaît mot par mot (mode "word") ou lettre par lettre (mode "char"), avec flou. */
export function SplitText({ text, as = "p", className, mode = "word", delay = 0, style }: { text: string; as?: any; className?: string; mode?: "word" | "char"; delay?: number; style?: React.CSSProperties }) {
    const [ref, inView] = useInView<HTMLElement>(0.3)
    const Tag = as
    const parts = mode === "word" ? text.split(/(\s+)/) : Array.from(text)
    let i = 0
    return (
        <Tag ref={ref} className={"st st-" + mode + (inView ? " st-in" : "") + (className ? " " + className : "")} style={style} aria-label={text}>
            {parts.map((p, k) => {
                if (/^\s+$/.test(p)) return <span key={k} aria-hidden="true">{p}</span>
                const d = delay + (mode === "word" ? 0.05 + i * 0.06 : 0.05 + i * 0.025)
                i++
                return <span key={k} aria-hidden="true" className="st-t" style={{ transitionDelay: d.toFixed(3) + "s" }}>{p}</span>
            })}
        </Tag>
    )
}
