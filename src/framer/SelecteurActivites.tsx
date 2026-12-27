import * as React from "react"
import { useNear } from "../components/useNear"
import { useEffect, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

type Img = { src?: string; alt?: string } | string | undefined
function sized(src: string, w: number): string {
    if (src && src.charAt(0) === "/" && src.indexOf("/images/") !== -1) return src.replace(/(-\d+)?\.webp$/, "-" + (w > 1024 ? 2048 : w > 512 ? 1024 : 512) + ".webp")
    if (!src || src.indexOf("framerusercontent.com/images/") < 0) return src
    return src.split("?")[0] + "?scale-down-to=" + w
}

function srcOf(img: Img): string {
    if (!img) return ""
    if (typeof img === "string") return img
    return img.src || ""
}

const CATS = ["Famille & enfants", "Gastronomie", "Patrimoine & nature"]

function Icon({ cat, color }) {
    const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
    if (cat === "Gastronomie") {
        return (
            <svg {...p}><path d="M7 3v8a2 2 0 0 0 2 2v8" /><path d="M5 3v6a2 2 0 0 0 2 2" /><path d="M11 3v6a2 2 0 0 1-2 2" /><path d="M17 21V3c-2 1-3 4-3 7 0 2 1 3 3 3" /></svg>
        )
    }
    if (cat === "Patrimoine & nature") {
        return (
            <svg {...p}><path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 16-9 0 12-4 16-9 16z" /><path d="M4 20c4-4 7-7 11-10" /></svg>
        )
    }
    return (
        <svg {...p}><circle cx="8" cy="6" r="2.5" /><circle cx="16.5" cy="8" r="2" /><path d="M4 21v-5a4 4 0 0 1 8 0v5" /><path d="M13 21v-3.5a3.5 3.5 0 0 1 7 0V21" /></svg>
    )
}

/**
 * Sélecteur d'activités en accordéon de photos, avec onglets par catégorie.
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 1100
 * @framerIntrinsicHeight 640
 */
export default function SelecteurActivites(props) {
    const { items, dark, light, accent, panelHeight } = props
    const all = (items || []) as any[]
    const cats = CATS.filter((c) => all.some((it) => it.category === c))
    const [cat, setCat] = useState(cats[0] || CATS[0])
    const list = all.filter((it) => it.category === cat)
    const [active, setActive] = useState(0)
    const [shown, setShown] = useState<number[]>([])
    const [w, setW] = useState(1100)
    const ref = React.useRef<HTMLDivElement>(null)
    const near = useNear(ref)

    useEffect(() => {
        const el = ref.current
        if (!el) return
        const ro = new ResizeObserver((e) => setW((e[0].target as HTMLElement).getBoundingClientRect().width))
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    useEffect(() => {
        setActive(0)
        if (RenderTarget.current() !== RenderTarget.preview) {
            setShown(list.map((_, i) => i))
            return
        }
        setShown([])
        const timers = list.map((_, i) => setTimeout(() => setShown((s) => [...s, i]), 140 * i + 60))
        return () => timers.forEach((t) => clearTimeout(t))
    }, [cat, list.length])

    const mobile = w < 640
    const h = mobile ? Math.max(560, list.length * 70 + 380) : panelHeight

    const linkStyle: React.CSSProperties = {
        color: dark, background: light, textDecoration: "none", padding: "9px 14px", fontSize: 11, fontWeight: 600,
        letterSpacing: "0.12em", textTransform: "uppercase", borderRadius: 999, whiteSpace: "nowrap",
    }

    return (
        <div ref={ref} style={{ width: "100%", fontFamily: "var(--sans)", color: light }}>
            <div role="tablist" style={{ display: "flex", flexWrap: mobile ? "nowrap" : "wrap", overflowX: mobile ? "auto" : "visible", scrollbarWidth: "none", justifyContent: mobile ? "flex-start" : "center", gap: 6, margin: "0 auto 28px", padding: 6, background: "rgba(255,255,255,0.45)", borderRadius: 999, width: "fit-content", maxWidth: "100%" }}>
                {cats.map((c) => (
                    <button
                        key={c}
                        role="tab"
                        aria-selected={c === cat}
                        onClick={() => setCat(c)}
                        style={{
                            border: "none", cursor: "pointer", borderRadius: 999, padding: mobile ? "10px 14px" : "12px 22px", flex: "0 0 auto", whiteSpace: "nowrap",
                            fontFamily: "var(--sans)", fontSize: mobile ? 11 : 12, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase",
                            background: c === cat ? dark : "transparent", color: c === cat ? light : dark, transition: "background .3s, color .3s",
                        }}
                    >
                        {c}
                    </button>
                ))}
            </div>

            <div style={{ display: "flex", flexDirection: mobile ? "column" : "row", height: h, gap: mobile ? 8 : 10, width: "100%" }}>
                {list.map((it, i) => {
                    const on = i === active
                    const vis = shown.includes(i)
                    const src = near ? sized(srcOf(it.image), 1024) : ""
                    return (
                        <div
                            key={cat + i}
                            onClick={() => setActive(i)}
                            onMouseEnter={() => { if (!mobile) setActive(i) }}
                            style={{
                                position: "relative", overflow: "hidden", cursor: on ? "default" : "pointer", borderRadius: 16,
                                flex: on ? "7 1 0%" : "1 1 0%", minWidth: mobile ? 0 : 64, minHeight: mobile ? 64 : 0,
                                backgroundColor: dark, backgroundImage: src ? "url(" + src + ")" : undefined,
                                backgroundSize: "cover", backgroundPosition: "center",
                                border: "2px solid " + (on ? light : "transparent"),
                                boxShadow: on ? "0 24px 60px rgba(0,0,0,0.35)" : "0 8px 24px rgba(0,0,0,0.18)",
                                opacity: vis ? 1 : 0, transform: vis ? "translate(0,0)" : mobile ? "translateY(30px)" : "translateX(-50px)",
                                transition: "flex .7s cubic-bezier(.65,0,.35,1), opacity .6s ease, transform .6s ease, box-shadow .5s, border-color .5s",
                            }}
                        >
                            <div style={{ position: "absolute", inset: 0, background: on ? (mobile ? "linear-gradient(180deg, rgba(30,20,20,0.1) 0%, rgba(30,20,20,0.75) 35%, rgba(30,20,20,0.93) 100%)" : "linear-gradient(180deg, rgba(0,0,0,0) 25%, rgba(30,20,20,0.75) 60%, rgba(30,20,20,0.92) 100%)") : "rgba(30,20,20,0.45)", transition: "background .6s" }} />
                            {it.distance ? (
                                <div style={{ position: "absolute", top: 14, left: 14, background: light, color: dark, fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", padding: "6px 12px", borderRadius: 999, opacity: on ? 1 : 0, transition: "opacity .4s" }}>
                                    {it.distance}
                                </div>
                            ) : null}
                            <div style={{ position: "absolute", left: mobile ? 14 : 16, right: 16, bottom: mobile ? 12 : 18, display: "flex", gap: 14, alignItems: on ? "flex-end" : "center" }}>
                                <div style={{ flex: "0 0 auto", width: 44, height: 44, borderRadius: 999, background: "rgba(30,20,20,0.55)", border: "1.5px solid " + light, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(6px)" }}>
                                    <Icon cat={cat} color={light} />
                                </div>
                                <div style={{ minWidth: 0, opacity: on ? 1 : mobile ? 1 : 0, transform: on ? "translateX(0)" : "translateX(20px)", transition: "opacity .6s ease .1s, transform .6s ease .1s", pointerEvents: on ? "auto" : "none", maxWidth: 560 }}>
                                    <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: on ? (mobile ? 26 : 34) : 18, lineHeight: 1.05, whiteSpace: on ? "normal" : "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.title}</div>
                                    {on ? (
                                        <div>
                                            {it.text ? <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: 1.5, color: light, opacity: 0.92 }}>{it.text}</p> : null}
                                            <div style={{ marginTop: 10, fontSize: 12.5, lineHeight: 1.6, color: accent }}>
                                                {it.address ? <div>{it.address}</div> : null}
                                                {it.phone ? <div>{it.phone}</div> : null}
                                                {it.info ? <div>{it.info}</div> : null}
                                            </div>
                                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
                                                {it.site ? <a href={it.site} target="_blank" rel="noopener" style={linkStyle}>Site web ↗</a> : null}
                                                {it.facebook ? <a href={it.facebook} target="_blank" rel="noopener" style={{ ...linkStyle, background: "transparent", color: light, border: "1px solid " + light }}>Facebook ↗</a> : null}
                                                {it.instagram ? <a href={it.instagram} target="_blank" rel="noopener" style={{ ...linkStyle, background: "transparent", color: light, border: "1px solid " + light }}>Instagram ↗</a> : null}
                                            </div>
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

SelecteurActivites.defaultProps = {
    items: [],
    dark: "#634543",
    light: "#EBE6D7",
    accent: "#DBCFB2",
    panelHeight: 520,
}

addPropertyControls(SelecteurActivites, {
    items: {
        type: ControlType.Array,
        title: "Activités",
        control: {
            type: ControlType.Object,
            controls: {
                category: { type: ControlType.Enum, title: "Catégorie", options: CATS },
                image: { type: ControlType.ResponsiveImage, title: "Photo" },
                title: { type: ControlType.String, title: "Titre" },
                distance: { type: ControlType.String, title: "Trajet" },
                text: { type: ControlType.String, title: "Texte", displayTextArea: true },
                address: { type: ControlType.String, title: "Adresse" },
                phone: { type: ControlType.String, title: "Téléphone" },
                info: { type: ControlType.String, title: "Infos" },
                site: { type: ControlType.Link, title: "Site web" },
                facebook: { type: ControlType.Link, title: "Facebook" },
                instagram: { type: ControlType.Link, title: "Instagram" },
            },
        },
    },
    dark: { type: ControlType.Color, title: "Brun" },
    light: { type: ControlType.Color, title: "Clair" },
    accent: { type: ControlType.Color, title: "Accent" },
    panelHeight: { type: ControlType.Number, title: "Hauteur", min: 300, max: 900 },
})
