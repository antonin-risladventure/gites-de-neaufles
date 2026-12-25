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
        const io = new IntersectionObserver((e) => {
            clearTimeout(t)
            if (e[0].isIntersecting) t = setTimeout(() => { setMount(true); io.disconnect() }, 1400)
        }, { threshold: 0.35 })
        io.observe(el)
        return () => { clearTimeout(t); io.disconnect() }
    }, [mount])
    const src = "https://maps.google.com/maps?q=" + encodeURIComponent(query) + "&t=" + (sat ? "k" : "m") + "&z=" + zoom + "&hl=fr&output=embed"

    const pill = (on: boolean, label: string, icon: string, click: () => void) => (
        <button
            onClick={click}
            aria-pressed={on}
            style={{
                border: "none", cursor: "pointer", borderRadius: 999, padding: "9px 16px", display: "flex", alignItems: "center", gap: 7,
                fontFamily: "var(--sans)", fontSize: 12, fontWeight: 600, letterSpacing: "0.06em",
                background: on ? ink : light, color: on ? light : ink, boxShadow: "0 6px 18px rgba(40,26,24,0.25)", transition: "background .25s, color .25s",
            }}
        >
            <span aria-hidden="true">{icon}</span>{label}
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
            /> : <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: "var(--sans)", fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: ink, opacity: 0.6 }}>Chargement de la carte…</span>}
            <div style={{ position: "absolute", top: 14, right: 14, display: "flex", gap: 8, zIndex: 2 }}>
                {pill(!sat, "Plan", "🗺️", () => setSat(false))}
                {pill(sat, "Satellite", "🛰️", () => setSat(true))}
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
