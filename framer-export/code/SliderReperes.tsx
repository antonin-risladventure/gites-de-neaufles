import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

/**
 * Slider des repères d'accès (temps de trajet), avec flèches, points et défilement auto.
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 560
 */
export default function SliderReperes(props) {
    const { items, perView, autoplay, delay, card, ink, accent } = props
    const list = (items || []) as any[]
    const trackRef = useRef<HTMLDivElement>(null)
    const [w, setW] = useState(560)
    const [index, setIndex] = useState(0)
    const [paused, setPaused] = useState(false)
    const [onScreen, setOnScreen] = useState(true)
    useEffect(() => {
        const el = trackRef.current
        if (!el || typeof IntersectionObserver === "undefined") return
        const io = new IntersectionObserver((e) => setOnScreen(e[0].isIntersecting))
        io.observe(el)
        return () => io.disconnect()
    }, [])

    useEffect(() => {
        const el = trackRef.current
        if (!el) return
        const ro = new ResizeObserver((e) => setW(e[0].contentRect.width))
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    const per = w < 420 ? 1.15 : perView
    const gap = 14
    const cardW = (w - gap * (Math.ceil(per) - 1)) / per
    const maxIndex = Math.max(0, list.length - Math.floor(per))

    const go = (i: number) => {
        const el = trackRef.current
        const n = (i + maxIndex + 1) % (maxIndex + 1)
        setIndex(n)
        if (el) el.scrollTo({ left: n * (cardW + gap), behavior: "smooth" })
    }

    useEffect(() => {
        if (!autoplay || paused || !onScreen || RenderTarget.current() !== RenderTarget.preview) return
        if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        const t = setInterval(() => go(index + 1), delay * 1000)
        return () => clearInterval(t)
    }, [autoplay, paused, onScreen, index, delay, cardW, maxIndex])

    const onScroll = () => {
        const el = trackRef.current
        if (!el) return
        const i = Math.round(el.scrollLeft / (cardW + gap))
        if (i !== index) setIndex(Math.min(maxIndex, i))
    }

    const arrow = (dir: number) => (
        <button
            aria-label={dir < 0 ? "Précédent" : "Suivant"}
            onClick={() => go(index + dir)}
            style={{ width: 42, height: 42, borderRadius: 999, border: "1px solid " + ink, background: "transparent", color: ink, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", transition: "background .2s, color .2s" }}
            className="srp-arrow"
        >
            {dir < 0 ? "←" : "→"}
        </button>
    )

    return (
        <div style={{ width: "100%", fontFamily: "Montserrat, sans-serif", color: ink }} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <style>{"@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Marcellus&display=swap');" +
                ".srp-track{scrollbar-width:none}.srp-track::-webkit-scrollbar{display:none}.srp-arrow:hover{background:" + ink + "!important;color:" + card + "!important}"}</style>
            <div
                ref={trackRef}
                className="srp-track"
                onScroll={onScroll}
                style={{ display: "flex", gap, overflowX: "auto", scrollSnapType: "x mandatory", scrollBehavior: "smooth", padding: "4px 4px 26px", margin: "-4px -4px -22px" }}
            >
                {list.map((it, i) => (
                    <div
                        key={i}
                        style={{
                            flex: "0 0 " + cardW + "px", scrollSnapAlign: "start", background: card, borderRadius: 18, padding: "22px 22px 20px", boxSizing: "border-box",
                            boxShadow: "0 1px 0 rgba(0,0,0,0.03), 0 10px 24px rgba(99,69,67,0.08)", minHeight: 150, display: "flex", flexDirection: "column", gap: 6,
                        }}
                    >
                        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: 40, lineHeight: 1, color: ink }}>{it.value}</div>
                        <div style={{ fontSize: 16, fontWeight: 600, color: ink, marginTop: 4 }}>{it.place}</div>
                        <div style={{ fontSize: 13, lineHeight: 1.5, color: ink, opacity: 0.75 }}>{it.detail}</div>
                    </div>
                ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 18 }}>
                <div style={{ display: "flex", gap: 8 }}>
                    {Array.from({ length: maxIndex + 1 }).map((_, i) => (
                        <button
                            key={i}
                            aria-label={"Aller au repère " + (i + 1)}
                            onClick={() => go(i)}
                            style={{ width: i === index ? 26 : 8, height: 8, borderRadius: 999, border: "none", padding: 0, cursor: "pointer", background: i === index ? accent : "rgba(99,69,67,0.25)", transition: "width .3s, background .3s" }}
                        />
                    ))}
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                    {arrow(-1)}
                    {arrow(1)}
                </div>
            </div>
        </div>
    )
}

SliderReperes.defaultProps = {
    items: [],
    perView: 2,
    autoplay: true,
    delay: 4,
    card: "#EBE6D7",
    ink: "#634543",
    accent: "#634543",
}

addPropertyControls(SliderReperes, {
    items: {
        type: ControlType.Array,
        title: "Repères",
        control: {
            type: ControlType.Object,
            controls: {
                value: { type: ControlType.String, title: "Temps" },
                place: { type: ControlType.String, title: "Lieu" },
                detail: { type: ControlType.String, title: "Détail" },
            },
        },
    },
    perView: { type: ControlType.Number, title: "Cartes visibles", min: 1, max: 4, step: 0.5 },
    autoplay: { type: ControlType.Boolean, title: "Défilement auto" },
    delay: { type: ControlType.Number, title: "Délai (s)", min: 2, max: 10 },
    card: { type: ControlType.Color, title: "Fond carte" },
    ink: { type: ControlType.Color, title: "Texte" },
    accent: { type: ControlType.Color, title: "Accent" },
})
