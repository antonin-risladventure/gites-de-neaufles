import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType } from "framer"

/**
 * Carte Google Maps intégrée (sans clé), avec deux pilules Plan / Satellite.
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 560
 * @framerIntrinsicHeight 560
 */
export default function CarteGoogle(props) {
    const { query, zoom, satelliteFirst, radius, ink, light } = props
    const [sat, setSat] = useState(!!satelliteFirst)
    // La carte Google est lourde : on ne la charge qu'une fois la section posée à l'écran depuis un instant,
    // pour ne pas faire saccader le défilement pendant qu'elle démarre.
    const boxRef = useRef<HTMLDivElement>(null)
    const [mount, setMount] = useState(false)
    useEffect(() => {
        const el = boxRef.current
        if (!el || mount) return
        let t: any = 0
        let last = 0
        const onScroll = () => { last = performance.now() }
        // On attend aussi que le défilement soit arrêté : le démarrage de la carte ne coupe jamais un geste.
        const tryMount = () => {
            if (performance.now() - last < 350) { t = setTimeout(tryMount, 350); return }
            setMount(true); io.disconnect()
        }
        const io = new IntersectionObserver((e) => {
            clearTimeout(t)
            if (e[0].isIntersecting) t = setTimeout(tryMount, 1200)
        }, { threshold: 0.35 })
        io.observe(el)
        window.addEventListener("scroll", onScroll, { passive: true })
        return () => { clearTimeout(t); io.disconnect(); window.removeEventListener("scroll", onScroll) }
    }, [mount])
    const src = "https://maps.google.com/maps?q=" + encodeURIComponent(query) + "&t=" + (sat ? "k" : "m") + "&z=" + zoom + "&hl=fr&output=embed"

    const pill = (on: boolean, label: string, click: () => void) => (
        <button
            onClick={click}
            aria-pressed={on}
            style={{
                border: "none", cursor: "pointer", borderRadius: 999, padding: "8px 14px",
                fontFamily: "var(--sans)", fontSize: 11, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase",
                background: on ? ink : "transparent", color: on ? light : ink, transition: "background .25s, color .25s",
            }}
        >
            {label}
        </button>
    )

    return (
        <div ref={boxRef} style={{ position: "relative", width: "100%", height: "100%", borderRadius: radius, overflow: "hidden", background: "#d9d2c3" }}>
            {mount ? <iframe
                key={src}
                title={"Carte : " + query}
                src={src}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
                allowFullScreen
            /> : <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", alignContent: "center", gap: 12, fontFamily: "var(--sans)", fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: ink }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
                <span style={{ opacity: 0.7 }}>Chargement de la carte</span>
            </span>}
            <div style={{ position: "absolute", top: 14, right: 14, display: "flex", gap: 2, padding: 3, borderRadius: 999, background: light, boxShadow: "0 6px 18px rgba(40,26,24,0.22)", zIndex: 2 }}>
                {pill(!sat, "Plan", () => setSat(false))}
                {pill(sat, "Satellite", () => setSat(true))}
            </div>
        </div>
    )
}

CarteGoogle.defaultProps = {
    query: "Neaufles-Auvergny 27250",
    zoom: 14,
    satelliteFirst: true,
    radius: 20,
    ink: "#634543",
    light: "#EBE6D7",
}

addPropertyControls(CarteGoogle, {
    query: { type: ControlType.String, title: "Lieu" },
    zoom: { type: ControlType.Number, title: "Zoom", min: 3, max: 20 },
    satelliteFirst: { type: ControlType.Boolean, title: "Satellite d'abord" },
    radius: { type: ControlType.Number, title: "Arrondi", min: 0, max: 60 },
    ink: { type: ControlType.Color, title: "Brun" },
    light: { type: ControlType.Color, title: "Clair" },
})
