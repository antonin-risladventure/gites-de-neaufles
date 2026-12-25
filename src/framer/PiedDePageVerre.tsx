import * as React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { useNear } from "../components/useNear"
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

function withAlpha(color: string, a: number): string {
    const c = (color || "").trim()
    if (c.startsWith("#")) {
        let h = c.slice(1)
        if (h.length === 3) h = h.split("").map((x) => x + x).join("")
        const n = parseInt(h.slice(0, 6), 16)
        return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"
    }
    const m = c.match(/rgba?\(([^)]+)\)/)
    if (m) {
        const p = m[1].split(",").map((x) => x.trim())
        return "rgba(" + p[0] + "," + p[1] + "," + p[2] + "," + a + ")"
    }
    return c
}

/**
 * Pied de page en verre dépoli sur une photo, avec un grand mot en verre
 * qui accroche la lumière et bascule avec la souris.
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1200
 */
export default function PiedDePageVerre(props) {
    const {
        photo, logo, brand, eyebrow, anchorId, headline, subline, phone, phoneHref, phone2, email, address,
        gites, domaine, reserver, instagram, facebook, wordmark, copyright, place, credits,
        tint, ink, accent,
    } = props

    const rootRef = useRef<HTMLDivElement>(null)
    const wordRef = useRef<HTMLDivElement>(null)
    const shineRef = useRef<HTMLDivElement>(null)
    const [w, setW] = useState(1200)
    const [touch, setTouch] = useState(false)

    useLayoutEffect(() => {
        const el = rootRef.current
        if (!el) return
        setW(el.getBoundingClientRect().width)
        const ro = new ResizeObserver((e) => { const nw = Math.round(e[0].contentRect.width); setW((old) => (Math.abs(old - nw) > 1 ? nw : old)) })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    useEffect(() => {
        if (RenderTarget.current() !== RenderTarget.preview) return
        const word = wordRef.current
        const shine = shineRef.current
        if (!word || !shine) return
        const fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches
        const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
        const big = (rootRef.current ? rootRef.current.getBoundingClientRect().width : 0) >= 1200
        if (!fine || reduce || !big) { setTouch(true); word.style.transform = "none"; shine.style.backgroundPosition = ""; return }
        setTouch(false)
        let raf = 0
        let visible = false
        let tx = 0.5, ty = 0.4, cx = 0.5, cy = 0.4
        const onMove = (ev: PointerEvent) => {
            if (ev.pointerType && ev.pointerType !== "mouse") return
            const r = word.getBoundingClientRect()
            tx = Math.min(1.2, Math.max(-0.2, (ev.clientX - r.left) / r.width))
            ty = Math.min(1.4, Math.max(-0.4, (ev.clientY - r.top) / r.height))
        }
        const tick = () => {
            cx += (tx - cx) * 0.08
            cy += (ty - cy) * 0.08
            word.style.transform = "perspective(900px) rotateX(" + ((0.5 - cy) * 10).toFixed(2) + "deg) rotateY(" + ((cx - 0.5) * 14).toFixed(2) + "deg)"
            shine.style.backgroundPosition = (cx * 100).toFixed(1) + "% " + (cy * 100).toFixed(1) + "%"
            raf = visible ? requestAnimationFrame(tick) : 0
        }
        const io = new IntersectionObserver((e) => {
            const v = e[0].isIntersecting
            if (v && !visible) { visible = true; raf = requestAnimationFrame(tick) }
            if (!v) { visible = false; cancelAnimationFrame(raf) }
        })
        io.observe(word)
        window.addEventListener("pointermove", onMove)
        return () => { io.disconnect(); cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove) }
    }, [w >= 1200])

    const mobile = w < 760
    const near = useNear(rootRef)
    const bg = near ? sized(srcOf(photo), w < 1000 ? 1024 : 2048) : ""
    const logoSrc = srcOf(logo)

    const glass = (opacity: number, blur?: boolean): React.CSSProperties => ({
        background: "linear-gradient(145deg, rgba(255,255,255,0.12), rgba(255,255,255,0) 36%, rgba(255,255,255,0.02) 67%, rgba(255,255,255,0.08)), " + withAlpha(tint, opacity),
        WebkitBackdropFilter: blur ? (mobile ? "blur(12px)" : "blur(18px) saturate(140%)") : undefined,
        backdropFilter: blur ? (mobile ? "blur(12px)" : "blur(18px) saturate(140%)") : undefined,
        boxShadow: "inset 0 1px 1px rgba(255,255,255,0.45), inset 1px 0 2px rgba(255,255,255,0.14), inset -1px -1px 2px rgba(255,255,255,0.3), inset 0 -6px 10px rgba(20,10,8,0.12), 0 24px 50px -24px rgba(20,10,8,0.6)",
        border: "1px solid rgba(255,255,255,0.22)",
    })

    const pill: React.CSSProperties = {
        ...glass(0.35), display: "inline-flex", alignItems: "center", gap: 8, padding: "7px 14px", borderRadius: 999,
        fontSize: 11, letterSpacing: "0.04em", color: ink, textDecoration: "none",
    }

    const contact = (label: string, href: string, sub: string) => (
        <a href={href} className="pdpv-contact" style={{ ...glass(0.45), display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "8px 8px 8px 20px", borderRadius: 999, color: ink, textDecoration: "none", width: mobile ? "100%" : 340, maxWidth: "100%" }}>
            <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                <span style={{ fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.75 }}>{sub}</span>
                <span style={{ fontSize: 14, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</span>
            </span>
            <span style={{ flex: "0 0 auto", width: 40, height: 40, borderRadius: 999, background: ink, color: "#3a2826", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>→</span>
        </a>
    )

    const column = (title: string, links: { label: string; href: string }[]) => (
        <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", marginBottom: 12, color: accent }}>{title}</div>
            {links.filter((l) => l && l.label).map((l, i) => (
                <a key={i} href={l.href} className="pdpv-link" style={{ display: "flex", justifyContent: "space-between", gap: 6, padding: "7px 0", fontSize: 13, color: ink, textDecoration: "none" }}>
                    <span>{l.label}</span><span className="pdpv-arrow">↗</span>
                </a>
            ))}
        </div>
    )

    const socials = [instagram ? { label: "Instagram", href: instagram } : null, facebook ? { label: "Facebook", href: facebook } : null].filter(Boolean) as any[]
    const cols = [
        column("Nos gîtes", gites || []),
        column("Le domaine", domaine || []),
        column("Réserver en ligne", reserver || []),
    ]
    if (socials.length) cols.push(column("Nous suivre", socials))

    return (
        <div
            ref={rootRef}
            id={anchorId || undefined}
            style={{
                position: "relative", width: "100%", padding: mobile ? "56px 16px 20px" : "110px 48px 28px", boxSizing: "border-box",
                backgroundColor: "#3a2826", backgroundImage: bg ? "linear-gradient(180deg, rgba(30,20,18,0.35), rgba(30,20,18,0.55)), url(" + bg + ")" : undefined,
                backgroundSize: "cover", backgroundPosition: "center", color: ink, fontFamily: "var(--sans)", overflow: "hidden",
            }}
        >
            <footer style={{ ...glass(0.42, true), position: "relative", maxWidth: 1180, margin: "0 auto", borderRadius: mobile ? 22 : 28, overflow: "hidden" }}>
                <div style={{ display: "grid", gridTemplateColumns: w < 1000 ? "1fr" : "minmax(0, 0.95fr) minmax(0, 1.25fr)", gap: mobile ? 28 : 40, padding: mobile ? "28px 20px 8px" : "44px 44px 10px" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                        <a href={((import.meta as any).env.BASE_URL || "/")} style={{ display: "flex", alignItems: "center", gap: 12, color: ink, textDecoration: "none" }}>
                            {logoSrc ? <img src={logoSrc} alt="" style={{ height: 30, width: "auto" }} /> : null}
                            <span style={{ fontFamily: "Marcellus, serif", fontSize: 15, letterSpacing: "0.14em", textTransform: "uppercase" }}>{brand}</span>
                        </a>
                        {eyebrow ? <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: accent, marginBottom: -8 }}>{eyebrow}</div> : null}
                        <div style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: mobile ? 34 : 44, lineHeight: 1.02, letterSpacing: "-0.01em" }}>{headline}</div>
                        <div style={{ fontSize: 14, lineHeight: 1.6, opacity: 0.9, maxWidth: 400 }}>{subline}</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 4 }}>
                            {phone ? contact(phone, phoneHref || "tel:" + phone.replace(/\s/g, ""), "Appeler") : null}
                            {phone2 ? contact(phone2, "tel:" + phone2.replace(/\s/g, ""), "Appeler") : null}
                            {email ? contact(email, "mailto:" + email, "Écrire") : null}
                        </div>
                        {address ? <div style={{ fontSize: 12, opacity: 0.8 }}>{address}</div> : null}
                    </div>
                    <div style={{ ...glass(0.25), borderRadius: 20, padding: mobile ? "22px 20px" : "26px 30px", alignSelf: "start", display: "grid", gridTemplateColumns: mobile ? "1fr 1fr" : "repeat(" + cols.length + ", minmax(0, 1fr))", gap: mobile ? 22 : 24 }}>
                        {cols.map((c, i) => <React.Fragment key={i}>{c}</React.Fragment>)}
                    </div>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, padding: mobile ? "16px 20px 0" : "18px 44px 0", position: "relative", zIndex: 2 }}>
                    <span style={pill}>{copyright}</span>
                    <span style={pill}><span style={{ width: 6, height: 6, borderRadius: 999, background: accent }} />{place}</span>
                </div>

                <div style={{ position: "relative", height: Math.round(Math.min(w * (mobile ? 0.235 : 0.2), 250) * 0.78), marginTop: mobile ? 6 : 0, overflow: "hidden" }}>
                    <div ref={wordRef} style={{ position: "absolute", left: 0, right: 0, top: mobile ? 0 : "-2%", textAlign: "center", transformStyle: "preserve-3d", willChange: "transform", userSelect: "none" }} aria-hidden="true">
                        <div
                            style={{
                                fontFamily: "var(--display)", fontWeight: 800, fontSize: Math.round(Math.min(w * (mobile ? 0.235 : 0.2), 250)), lineHeight: 1, letterSpacing: "-0.02em",
                                color: "rgba(255,255,255,0.14)", WebkitTextStroke: "1.5px rgba(255,255,255,0.55)",
                                textShadow: "0 1px 0 rgba(255,255,255,0.35), 0 -1px 0 rgba(0,0,0,0.15), 0 14px 22px rgba(20,10,8,0.35)",
                            }}
                        >
                            {wordmark}
                        </div>
                        <div
                            ref={shineRef}
                            className={touch ? "pdpv-shine-auto" : undefined}
                            style={{
                                position: "absolute", inset: 0, fontFamily: "var(--display)", fontWeight: 800, fontSize: Math.round(Math.min(w * (mobile ? 0.235 : 0.2), 250)), lineHeight: 1, letterSpacing: "-0.02em",
                                color: "transparent", backgroundImage: "radial-gradient(circle at center, rgba(255,255,255,0.95) 0, rgba(255,240,220,0.55) 9%, rgba(255,255,255,0) 26%)",
                                backgroundSize: "220% 260%", backgroundPosition: "50% 40%", WebkitBackgroundClip: "text", backgroundClip: "text", mixBlendMode: "screen",
                            }}
                        >
                            {wordmark}
                        </div>
                    </div>
                </div>
                <h2 style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>{wordmark}</h2>
            </footer>
            {credits ? <div style={{ maxWidth: 1180, margin: "14px auto 0", fontSize: 10.5, lineHeight: 1.5, color: ink, opacity: 0.8, textAlign: mobile ? "left" : "right" }}>{credits}</div> : null}

            <style>{"@import url('https://fonts.googleapis.com/css2?family=Marcellus&display=swap');"}</style>
            <style>{".pdpv-link .pdpv-arrow{opacity:0;transition:opacity .2s}.pdpv-link:hover .pdpv-arrow{opacity:1}.pdpv-link:hover span:first-child{text-decoration:underline;text-underline-offset:4px}" +
                ".pdpv-contact{transition:transform .25s}@media (hover: hover){.pdpv-contact:hover{transform:translateY(-2px)}}" +
                "@keyframes pdpvShine{0%{background-position:0% 40%}100%{background-position:100% 40%}}.pdpv-shine-auto{animation:pdpvShine 7s ease-in-out infinite alternate}" +
                "@media (prefers-reduced-motion: reduce){.pdpv-shine-auto{animation:none}}"}</style>
        </div>
    )
}

const LINK_ITEM: any = { type: ControlType.Object, controls: { label: { type: ControlType.String, title: "Texte" }, href: { type: ControlType.Link, title: "Lien" } } }

PiedDePageVerre.defaultProps = {
    brand: "Gîtes de Neaufles",
    eyebrow: "Réservation",
    anchorId: "contact",
    headline: "Le calme de la campagne, à 1h45 de Paris.",
    subline: "Trois gîtes de charme avec piscine couverte, à Neaufles-Auvergny, dans le pays d’Ouche.",
    phone: "07 50 28 80 07",
    phone2: "06 47 98 50 10",
    email: "cng27250@gmail.com",
    address: "27250 Neaufles-Auvergny, Eure, Normandie",
    gites: [],
    domaine: [],
    reserver: [],
    instagram: "",
    facebook: "",
    wordmark: "Neaufles",
    copyright: "© 2026 Gîtes de Neaufles",
    place: "Neaufles-Auvergny · Normandie",
    credits: "",
    tint: "rgb(99, 69, 67)",
    ink: "#F4EFE3",
    accent: "#DBCFB2",
}

addPropertyControls(PiedDePageVerre, {
    photo: { type: ControlType.ResponsiveImage, title: "Photo de fond" },
    logo: { type: ControlType.ResponsiveImage, title: "Logo" },
    brand: { type: ControlType.String, title: "Nom" },
    eyebrow: { type: ControlType.String, title: "Surtitre" },
    anchorId: { type: ControlType.String, title: "Ancre (id)" },
    headline: { type: ControlType.String, title: "Phrase", displayTextArea: true },
    subline: { type: ControlType.String, title: "Sous-titre", displayTextArea: true },
    phone: { type: ControlType.String, title: "Téléphone" },
    phoneHref: { type: ControlType.String, title: "Lien tél." },
    phone2: { type: ControlType.String, title: "Téléphone 2" },
    email: { type: ControlType.String, title: "E-mail" },
    address: { type: ControlType.String, title: "Adresse" },
    gites: { type: ControlType.Array, title: "Nos gîtes", control: LINK_ITEM },
    domaine: { type: ControlType.Array, title: "Le domaine", control: LINK_ITEM },
    reserver: { type: ControlType.Array, title: "Réserver", control: LINK_ITEM },
    instagram: { type: ControlType.Link, title: "Instagram" },
    facebook: { type: ControlType.Link, title: "Facebook" },
    wordmark: { type: ControlType.String, title: "Grand mot" },
    copyright: { type: ControlType.String, title: "Copyright" },
    place: { type: ControlType.String, title: "Lieu" },
    credits: { type: ControlType.String, title: "Crédits photos", displayTextArea: true },
    tint: { type: ControlType.Color, title: "Teinte verre" },
    ink: { type: ControlType.Color, title: "Texte" },
    accent: { type: ControlType.Color, title: "Accent" },
})
