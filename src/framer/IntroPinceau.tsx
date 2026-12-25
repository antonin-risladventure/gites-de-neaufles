import * as React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

// Joue une seule fois par chargement du site (pas quand on revient sur l'accueil depuis une autre page).
let alreadyPlayed = false

const BRUSH =
    "M-12 98 C 18 98, 40 46, 78 44 C 116 42, 130 88, 96 96 C 64 102, 58 66, 110 62 " +
    "C 186 56, 246 104, 326 92 C 396 82, 428 58, 498 66 C 552 72, 586 94, 614 90"

function findNavLogo(text: string): HTMLElement | null {
    const want = text.trim().toLowerCase()
    const nodes = Array.from(document.querySelectorAll("nav p, nav span, nav h1, nav div")) as HTMLElement[]
    for (const el of nodes) {
        if (el.children.length > 0) continue
        if ((el.textContent || "").trim().toLowerCase() !== want) continue
        const r = el.getBoundingClientRect()
        if (r.width > 0 && r.height > 0 && r.top < 200) return el
    }
    return null
}

/**
 * Intro du site : un trait de pinceau dessine « Gîtes de Neaufles » au centre,
 * puis le mot va se poser sur le logo du menu et la page apparaît.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 200
 * @framerIntrinsicHeight 40
 */
export default function IntroPinceau(props) {
    const { text, background, ink, brush, fontFamily } = props
    const isPreview = RenderTarget.current() === RenderTarget.preview
    const [phase, setPhase] = useState<"off" | "wait" | "draw" | "move" | "fade">("off")
    const [style, setStyle] = useState<any>(null)
    const [move, setMove] = useState<string>("none")
    const wordRef = useRef<HTMLDivElement>(null)
    const timers = useRef<any[]>([])

    // Décision avant le premier affichage : jouer l'intro ou non.
    useLayoutEffect(() => {
        if (!isPreview || alreadyPlayed) return
        // Une seule fois par visite : en rechargeant ou en revenant sur l'accueil, on arrive direct sur le site.
        try { if (sessionStorage.getItem("gdn-intro")) { alreadyPlayed = true; return } sessionStorage.setItem("gdn-intro", "1") } catch (e) {}
        const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
        alreadyPlayed = true
        if (reduce) return
        ;(window as any).__gdnIntroActive = true
        document.documentElement.style.overflow = "hidden"
        setPhase("wait")
    }, [])

    const finish = () => {
        timers.current.forEach(clearTimeout)
        timers.current = []
        ;(window as any).__gdnIntroActive = false
        window.dispatchEvent(new Event("gdn:intro-done"))
        document.documentElement.style.overflow = ""
        setPhase("off")
    }

    // Quand les polices sont prêtes : mesurer le logo du menu et lancer la séquence.
    useEffect(() => {
        if (phase !== "wait") return
        let cancelled = false
        let started = false
        const start = () => {
            if (cancelled || started) return
            started = true
            const logo = findNavLogo(text)
            const cs = logo ? getComputedStyle(logo) : null
            const baseSize = cs ? parseFloat(cs.fontSize) : 17
            const vw = window.innerWidth
            const probe = document.createElement("span")
            probe.textContent = text
            probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font-family:" + (cs ? cs.fontFamily : fontFamily) +
                ";font-size:" + baseSize + "px;letter-spacing:" + (cs ? cs.letterSpacing : "0.14em") + ";text-transform:" + (cs ? cs.textTransform : "uppercase")
            document.body.appendChild(probe)
            const w0 = probe.getBoundingClientRect().width || 200
            document.body.removeChild(probe)
            const s = Math.max(1.4, (vw < 640 ? 0.86 : 0.7) * vw / w0)
            const ls = cs ? cs.letterSpacing : "0.14em"
            setStyle({
                fontFamily: cs ? cs.fontFamily : fontFamily,
                fontSize: baseSize * s,
                letterSpacing: ls.indexOf("px") > 0 ? parseFloat(ls) * s + "px" : ls,
                textTransform: cs ? cs.textTransform : "uppercase",
                color: cs ? cs.color : ink,
            })
            setPhase("draw")
            timers.current.push(setTimeout(() => {
                const word = wordRef.current
                const target = findNavLogo(text)
                if (!word || !target) { setPhase("fade"); return }
                const a = word.getBoundingClientRect()
                const b = target.getBoundingClientRect()
                const dx = b.left + b.width / 2 - (a.left + a.width / 2)
                const dy = b.top + b.height / 2 - (a.top + a.height / 2)
                setMove("translate(" + dx + "px," + dy + "px) scale(" + (b.width / a.width) + ")")
                setPhase("move")
            }, 2300))
            timers.current.push(setTimeout(() => { window.dispatchEvent(new Event("gdn:intro-done")); setPhase("fade") }, 3300))
            timers.current.push(setTimeout(finish, 4000))
        }
        const fonts: any = (document as any).fonts
        const fallback = setTimeout(start, 900)
        if (fonts && fonts.load) {
            Promise.all([fonts.load("20px " + fontFamily), fonts.ready]).then(() => { clearTimeout(fallback); start() }).catch(() => {})
        }
        return () => { cancelled = true; clearTimeout(fallback) }
    }, [phase === "wait"])

    useEffect(() => () => { timers.current.forEach(clearTimeout); document.documentElement.style.overflow = "" }, [])

    // Dans l'éditeur Framer : simple repère, l'intro ne se joue que dans l'aperçu et sur le site.
    if (!isPreview) {
        return (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 999, background: ink, color: background, fontFamily: "var(--sans)", fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                Intro pinceau · visible dans l’aperçu
            </div>
        )
    }
    if (phase === "off") return null

    const chars: string[] = String(text || "").split("")
    const n = chars.length
    const fading = phase === "fade"

    return (
        <div
            aria-hidden="true"
            onClick={finish}
            style={{ position: "fixed", inset: 0, zIndex: 1000, pointerEvents: "auto", cursor: "pointer" }}
        >
            <style>{"@import url('https://fonts.googleapis.com/css2?family=Marcellus&display=swap');" +
                "@keyframes gdnBrush{0%{stroke-dashoffset:1;opacity:0}4%{opacity:1}39%{stroke-dashoffset:0}96%{opacity:1}100%{stroke-dashoffset:-1;opacity:0}}" +
                "@keyframes gdnLetter{from{opacity:0;transform:translateY(0.32em);filter:blur(6px)}to{opacity:1;transform:none;filter:blur(0)}}"}</style>
            <div style={{ position: "absolute", inset: 0, background: background, opacity: fading ? 0 : 1, transition: "opacity .7s cubic-bezier(.22,1,.36,1)" }} />
            {style ? (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                    <div
                        ref={wordRef}
                        style={{
                            position: "relative", whiteSpace: "nowrap", lineHeight: 1.1, ...style,
                            transform: phase === "move" || phase === "fade" ? move : "none",
                            transformOrigin: "50% 50%",
                            transition: "transform 1.05s cubic-bezier(.76,0,.24,1)",
                        }}
                    >
                        {chars.map((c, i) => (
                            <span
                                key={i}
                                style={{
                                    display: "inline-block",
                                    whiteSpace: "pre",
                                    animation: "gdnLetter .55s cubic-bezier(.22,1,.36,1) both",
                                    animationDelay: (1.2 + 1.35 * ((i + 0.5) / n)).toFixed(3) + "s",
                                }}
                            >
                                {c}
                            </span>
                        ))}
                        <svg
                            viewBox="0 0 600 137"
                            preserveAspectRatio="none"
                            style={{ position: "absolute", left: "-4%", top: "-20%", width: "108%", height: "140%", overflow: "visible", pointerEvents: "none" }}
                        >
                            <path
                                d={BRUSH}
                                pathLength={1}
                                fill="none"
                                stroke={brush}
                                strokeWidth={10}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                vectorEffect="non-scaling-stroke"
                                style={{ strokeDasharray: "1 1", strokeDashoffset: 1, animation: "gdnBrush 2.3s linear .3s both" }}
                            />
                        </svg>
                    </div>
                </div>
            ) : null}
        </div>
    )
}

IntroPinceau.defaultProps = {
    text: "Gîtes de Neaufles",
    background: "#EBE6D7",
    ink: "#634543",
    brush: "#977F68",
    fontFamily: "Marcellus",
}

addPropertyControls(IntroPinceau, {
    text: { type: ControlType.String, title: "Texte" },
    background: { type: ControlType.Color, title: "Fond" },
    ink: { type: ControlType.Color, title: "Texte (secours)" },
    brush: { type: ControlType.Color, title: "Pinceau" },
    fontFamily: { type: ControlType.String, title: "Police (secours)" },
})
