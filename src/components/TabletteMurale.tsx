import * as React from "react"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { animate, motion, useMotionValue, useScroll, useTransform } from "framer-motion"

/**
 * Section « Une tablette dans chaque gîte » : une vraie tablette fixée au mur d'un gîte,
 * éclairée par la lumière d'une fenêtre. Au toucher, la caméra s'approche, la tablette vient
 * se placer devant l'écran, se déverrouille, et on peut s'en servir comme sur place.
 *
 * L'écran est dessiné à sa taille réelle (celle du zoom) puis réduit sur le mur : au zoom,
 * rien ne se recompose, la tablette grandit simplement jusqu'à sa taille normale.
 */

type Img = { src?: string; alt?: string } | string | undefined
function srcOf(img: Img): string {
    if (!img) return ""
    return typeof img === "string" ? img : img.src || ""
}
function sized(src: string, w: number): string {
    if (src && src.charAt(0) === "/" && src.indexOf("/images/") !== -1) return src.replace(/(-\d+)?\.webp$/, "-" + (w > 1024 ? 2048 : w > 512 ? 1024 : 512) + ".webp")
    return src
}

const TABS = [
    { id: "accueil", label: "Accueil" },
    { id: "gite", label: "Mon gîte" },
    { id: "faire", label: "À faire" },
    { id: "restos", label: "Restaurants" },
    { id: "contact", label: "Contact" },
]
const CAMERA: [number, number, number, number] = [0.76, 0, 0.24, 1]
const ZOOM_S = 1.05
const TOP_ROOM = 66

function TabIcon({ id, color, size = 20 }: { id: string; color: string; size?: number }) {
    const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
    if (id === "accueil") return <svg {...p}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></svg>
    if (id === "gite") return <svg {...p}><path d="M4 20V9l8-5 8 5v11" /><path d="M9 20v-6h6v6" /></svg>
    if (id === "faire") return <svg {...p}><path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 16-9 0 12-4 16-9 16z" /><path d="M4 20c4-4 7-7 11-10" /></svg>
    if (id === "restos") return <svg {...p}><path d="M7 3v8a2 2 0 0 0 2 2v8" /><path d="M5 3v6a2 2 0 0 0 2 2" /><path d="M11 3v6a2 2 0 0 1-2 2" /><path d="M17 21V3c-2 1-3 4-3 7 0 2 1 3 3 3" /></svg>
    return <svg {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>
}

function StatusIcons({ color, h }: { color: string; h: number }) {
    return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: h * 0.45 }} aria-hidden="true">
            <svg width={h * 1.3} height={h} viewBox="0 0 26 20" fill={color}><path d="M13 4.2c3.6 0 6.9 1.4 9.4 3.7l1.6-1.7C21 3.4 17.2 1.8 13 1.8S5 3.4 2 6.2l1.6 1.7C6.1 5.6 9.4 4.2 13 4.2zm0 4.6c2.3 0 4.4.9 6 2.3l1.6-1.7c-2-1.8-4.7-3-7.6-3s-5.6 1.2-7.6 3L7 11.1c1.6-1.4 3.7-2.3 6-2.3zm0 4.6c1.1 0 2 .4 2.7 1L13 17.3l-2.7-2.9c.7-.6 1.6-1 2.7-1z" /></svg>
            <svg width={h * 2} height={h} viewBox="0 0 40 20"><rect x="1" y="2" width="33" height="16" rx="5" fill="none" stroke={color} strokeOpacity="0.55" strokeWidth="1.6" /><rect x="4" y="5" width="24" height="10" rx="2.5" fill={color} /><path d="M36.5 7.5v5c1.1-.4 1.8-1.4 1.8-2.5s-.7-2.1-1.8-2.5z" fill={color} fillOpacity="0.55" /></svg>
        </span>
    )
}

/** Taille réelle de la tablette une fois zoomée, d'après la fenêtre. */
function deviceSize(vw: number, vh: number) {
    const portrait = vw < 760 || (vh > vw * 1.1 && vw < 1100)
    const availH = Math.max(320, vh - TOP_ROOM - 22)
    if (portrait) {
        const R = 0.7
        const w = Math.round(Math.min(600, vw - 24, availH * R))
        return { portrait, w, h: Math.round(w / R), bezel: Math.round(w * 0.042), radius: Math.round(w * 0.075), rim: Math.max(2, Math.round(w * 0.006)) }
    }
    const R = 1.43
    const w = Math.round(Math.min(1240, vw - 72, availH * R))
    return { portrait, w, h: Math.round(w / R), bezel: Math.round(w * 0.03), radius: Math.round(w * 0.045), rim: Math.max(2, Math.round(w * 0.0035)) }
}

const WALL_NOISE =
    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.35 0 0 0 0 0.25 0 0 0 0 0.18 0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")"
const WALL_MOTTLE =
    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='900' height='900'><filter id='m'><feTurbulence type='fractalNoise' baseFrequency='0.006' numOctaves='4' seed='7'/><feColorMatrix values='0 0 0 0 0.42 0 0 0 0 0.32 0 0 0 0 0.24 0 0 0 0.9 -0.32'/></filter><rect width='100%' height='100%' filter='url(%23m)'/></svg>\")"

export default function TabletteMurale(props: any) {
    const { eyebrow, title, subtitle, gites, activities, restaurants, phone, phone2, email, dark, light, paper, accent } = props
    const list = (gites || []) as any[]
    const acts = (activities || []) as any[]
    const restos = (restaurants || []) as any[]

    const rootRef = useRef<HTMLDivElement>(null)
    const slotRef = useRef<HTMLDivElement>(null)
    const openBtnRef = useRef<HTMLButtonElement>(null)
    const closeBtnRef = useRef<HTMLButtonElement>(null)
    const appRef = useRef<HTMLDivElement>(null)

    const [w, setW] = useState(1200)
    const [win, setWin] = useState({ vw: 1440, vh: 900 })
    const [g, setG] = useState(0)
    const [tab, setTab] = useState("accueil")
    const [zoom, setZoom] = useState<"wall" | "zooming" | "open" | "closing">("wall")
    const [unlocked, setUnlocked] = useState(false)
    const [screenOn, setScreenOn] = useState(false)
    const [inView, setInView] = useState(false)
    const [now, setNow] = useState(() => new Date())
    const reduce = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const fine = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches

    useLayoutEffect(() => {
        const el = rootRef.current
        if (!el) return
        setW(el.getBoundingClientRect().width)
        setWin({ vw: window.innerWidth, vh: window.innerHeight })
        const ro = new ResizeObserver((e) => {
            const nw = Math.round(e[0].contentRect.width)
            setW((o) => (Math.abs(o - nw) > 1 ? nw : o))
            setWin((o) => (o.vw === window.innerWidth && o.vh === window.innerHeight ? o : { vw: window.innerWidth, vh: window.innerHeight }))
        })
        ro.observe(el)
        const onResize = () => setWin({ vw: window.innerWidth, vh: window.innerHeight })
        window.addEventListener("resize", onResize)
        return () => { ro.disconnect(); window.removeEventListener("resize", onResize) }
    }, [])

    // L'écran s'allume quand la section arrive à l'écran.
    useEffect(() => {
        const el = slotRef.current
        if (!el) return
        const io = new IntersectionObserver((e) => {
            setInView(e[0].isIntersecting)
            if (e[0].isIntersecting) setScreenOn(true)
        }, { threshold: 0.2 })
        io.observe(el)
        return () => io.disconnect()
    }, [])

    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 20000)
        return () => clearInterval(t)
    }, [])

    // Sur le mur, l'écran de veille passe d'un gîte à l'autre.
    useEffect(() => {
        if (!inView || zoom !== "wall" || reduce || list.length < 2) return
        const t = setInterval(() => setG((v) => (v + 1) % list.length), 5200)
        return () => clearInterval(t)
    }, [inView, zoom, reduce, list.length])

    const D = deviceSize(win.vw, win.vh)
    const narrow = D.w < 640
    const inlineW = Math.round(D.portrait ? Math.min(w * (w < 760 ? 0.66 : 0.46), 330) : w < 1000 ? w * 0.74 : Math.min(w * 0.56, 680))
    const s0 = inlineW / D.w
    const inlineH = Math.round(D.h * s0)
    const sw = D.w - 2 * (D.bezel + D.rim)
    const sh = D.h - 2 * (D.bezel + D.rim)

    // Défilement : la caméra s'approche du mur, la lumière de la fenêtre glisse.
    const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start end", "end start"] })
    const approach = useTransform(scrollYProgress, [0.12, 0.45], [0.93, 1], { clamp: true })
    const wallScale = useTransform(scrollYProgress, [0.1, 0.5], [1.07, 1], { clamp: true })
    const lightX = useTransform(scrollYProgress, [0, 1], [-70, 70])
    const glareX = useTransform(scrollYProgress, [0, 1], ["-30%", "30%"])
    const camera = useMotionValue(1)
    const camScale = useTransform([wallScale, camera] as any, ([a, b]: any) => a * b)

    const x = useMotionValue(0)
    const y = useMotionValue(0)
    const scale = useMotionValue(s0)
    const zoomRef = useRef(zoom)
    zoomRef.current = zoom
    const geo = useRef({ s0, inlineW, inlineH, D })
    geo.current = { s0, inlineW, inlineH, D }

    const placeOnWall = useCallback(() => {
        const a = approach.get()
        const k = geo.current
        scale.set(k.s0 * a)
        x.set((k.inlineW * (1 - a)) / 2)
        y.set((k.inlineH * (1 - a)) / 2)
    }, [])

    useEffect(() => approach.on("change", () => { if (zoomRef.current === "wall") placeOnWall() }), [])
    useLayoutEffect(() => { if (zoom === "wall") placeOnWall() }, [zoom, s0, inlineW, inlineH])

    const wallRect = () => {
        const r = slotRef.current ? slotRef.current.getBoundingClientRect() : { left: 0, top: 0 }
        const a = approach.get()
        return { x: r.left + (inlineW * (1 - a)) / 2, y: r.top + (inlineH * (1 - a)) / 2, s: s0 * a }
    }
    const target = () => ({ x: Math.round((win.vw - D.w) / 2), y: Math.round(TOP_ROOM + (win.vh - TOP_ROOM - 22 - D.h) / 2) })

    const lockScroll = (on: boolean) => {
        const html = document.documentElement
        if (on) {
            const sb = window.innerWidth - html.clientWidth
            html.style.overflow = "hidden"
            if (sb > 0) html.style.paddingRight = sb + "px"
        } else {
            html.style.overflow = ""
            html.style.paddingRight = ""
        }
    }

    const startRef = useRef({ x: 0, y: 0, s: 1 })
    const open = () => {
        if (zoom !== "wall") return
        startRef.current = wallRect()
        lockScroll(true)
        // Mesure l'écran au moment du toucher : la tablette zoomée tient toujours dans la fenêtre.
        setWin({ vw: window.innerWidth, vh: window.innerHeight })
        setZoom("zooming")
    }

    // Passage en plein écran : la tablette part exactement d'où elle était sur le mur.
    useLayoutEffect(() => {
        if (zoom !== "zooming") return
        const st = startRef.current
        x.set(st.x); y.set(st.y); scale.set(st.s)
        const t = target()
        const dur = reduce ? 0.01 : ZOOM_S
        const opts = { duration: dur, ease: CAMERA }
        const a1 = animate(x, t.x, opts)
        const a2 = animate(y, t.y, opts)
        const a3 = animate(scale, 1, { ...opts, onComplete: () => setZoom("open") })
        const a4 = animate(camera, 1.35, opts)
        const un = setTimeout(() => setUnlocked(true), reduce ? 0 : dur * 620)
        return () => { a1.stop(); a2.stop(); a3.stop(); a4.stop(); clearTimeout(un) }
    }, [zoom === "zooming"])

    const close = () => {
        if (zoom !== "open") return
        setZoom("closing")
    }

    useEffect(() => {
        if (zoom !== "closing") return
        const back = wallRect()
        const dur = reduce ? 0.01 : 0.95
        const opts = { duration: dur, ease: CAMERA }
        const lockT = setTimeout(() => setUnlocked(false), reduce ? 0 : 120)
        const a1 = animate(x, back.x, opts)
        const a2 = animate(y, back.y, opts)
        const a4 = animate(camera, 1, opts)
        const a3 = animate(scale, back.s, { ...opts, onComplete: () => { lockScroll(false); setZoom("wall"); setTab("accueil"); if (openBtnRef.current) openBtnRef.current.focus({ preventScroll: true }) } })
        return () => { a1.stop(); a2.stop(); a3.stop(); a4.stop(); clearTimeout(lockT) }
    }, [zoom === "closing"])

    useEffect(() => {
        if (zoom !== "open") return
        if (closeBtnRef.current) closeBtnRef.current.focus({ preventScroll: true })
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close() }
        document.addEventListener("keydown", onKey)
        return () => document.removeEventListener("keydown", onKey)
    }, [zoom])

    // Si la fenêtre change de taille pendant l'utilisation, la tablette reste centrée.
    useEffect(() => {
        if (zoom !== "open") return
        const t = target()
        x.set(t.x); y.set(t.y); scale.set(1)
    }, [win.vw, win.vh])

    useEffect(() => () => lockScroll(false), [])
    useEffect(() => { if (appRef.current) appRef.current.scrollTop = 0 }, [tab, g])

    const floating = zoom !== "wall"
    const isOpen = zoom === "open"
    const gite = list[g] || {}
    const eq = String(gite.equipments || "").split("\n").map((s) => s.trim()).filter(Boolean)
    const time = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    const dateRaw = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
    const date = dateRaw.charAt(0).toUpperCase() + dateRaw.slice(1)

    // ---------- Écran : l'application du gîte ----------
    const card: React.CSSProperties = { background: "#fff", borderRadius: 14, padding: narrow ? "12px 14px" : "14px 16px", boxShadow: "0 1px 0 rgba(0,0,0,0.04), 0 6px 16px rgba(60,40,38,0.08)" }
    const h3: React.CSSProperties = { fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: narrow ? 26 : 32, margin: "0 0 12px", color: dark, lineHeight: 1.05 }
    const grid2 = narrow || sw < 760 ? "1fr" : "1fr 1fr"

    const screen = () => {
        if (tab === "gite") {
            return (
                <div className="tm-page">
                    <h3 style={h3}>{gite.name}</h3>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                        {[gite.guests + " voyageurs", gite.bedrooms + " chambres", gite.bathrooms + " salles de bain"].map((t, i) => (
                            <span key={i} style={{ background: dark, color: light, borderRadius: 999, padding: "6px 12px", fontSize: 11, fontWeight: 600, letterSpacing: "0.06em" }}>{t}</span>
                        ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: grid2, gap: 8 }}>
                        {eq.map((e, i) => (
                            <div key={i} style={{ ...card, display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13, color: dark, padding: "10px 12px" }}>
                                <span style={{ color: accent, fontWeight: 700 }}>✓</span><span>{e}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )
        }
        if (tab === "faire" || tab === "restos") {
            const items = tab === "faire" ? acts : restos
            return (
                <div className="tm-page">
                    <h3 style={h3}>{tab === "faire" ? "À faire autour de vous" : "Où manger ?"}</h3>
                    <div style={{ display: "grid", gridTemplateColumns: grid2, gap: 8 }}>
                        {items.map((a, i) => (
                            <a key={i} href={a.link || undefined} target="_blank" rel="noopener" className="tm-tile" style={{ ...card, display: "flex", gap: 12, alignItems: "center", textDecoration: "none", color: dark, padding: 8 }}>
                                <span style={{ flex: "0 0 auto", width: 56, height: 56, borderRadius: 10, backgroundColor: paper, backgroundImage: srcOf(a.image) ? "url(" + sized(srcOf(a.image), 512) + ")" : undefined, backgroundSize: "cover", backgroundPosition: "center" }} />
                                <span style={{ minWidth: 0, flex: 1 }}>
                                    <span style={{ display: "block", fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.title}</span>
                                    <span style={{ display: "block", fontSize: 12, opacity: 0.75 }}>{[a.distance, a.phone].filter(Boolean).join(" · ")}</span>
                                </span>
                                <span aria-hidden="true" style={{ opacity: 0.5, fontSize: 13 }}>↗</span>
                            </a>
                        ))}
                    </div>
                </div>
            )
        }
        if (tab === "contact") {
            const btn = (label: string, sub: string, href: string) => (
                <a href={href} className="tm-tile" style={{ ...card, display: "flex", justifyContent: "space-between", alignItems: "center", textDecoration: "none", color: dark }}>
                    <span><span style={{ display: "block", fontSize: 10.5, letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.7 }}>{sub}</span><span style={{ fontSize: 15, fontWeight: 600 }}>{label}</span></span>
                    <span style={{ width: 38, height: 38, borderRadius: 999, background: dark, color: light, display: "flex", alignItems: "center", justifyContent: "center" }}>→</span>
                </a>
            )
            return (
                <div className="tm-page" style={{ maxWidth: 460 }}>
                    <h3 style={h3}>Une question pendant votre séjour ?</h3>
                    <p style={{ fontSize: 14, lineHeight: 1.55, color: dark, opacity: 0.85, margin: "0 0 16px" }}>Nous sommes joignables par téléphone ou par e-mail, avant comme pendant votre séjour.</p>
                    <div style={{ display: "grid", gap: 10 }}>
                        {phone ? btn(phone, "Appeler", "tel:" + phone.replace(/\s/g, "")) : null}
                        {phone2 ? btn(phone2, "Appeler", "tel:" + phone2.replace(/\s/g, "")) : null}
                        {email ? btn(email, "Écrire", "mailto:" + email) : null}
                    </div>
                </div>
            )
        }
        const photo = sized(srcOf(gite.image), sw > 900 ? 2048 : 1024)
        return (
            <div className="tm-page" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", height: narrow ? Math.max(210, Math.round(sh * 0.36)) : Math.max(260, Math.round(sh * 0.62)), backgroundColor: dark, backgroundImage: photo ? "url(" + photo + ")" : undefined, backgroundSize: "cover", backgroundPosition: "center" }}>
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(40,26,24,0) 30%, rgba(40,26,24,0.85) 100%)" }} />
                    <div style={{ position: "absolute", left: 18, right: 18, bottom: 16, color: light }}>
                        <div style={{ fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", opacity: 0.85 }}>Bienvenue à</div>
                        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: narrow ? 36 : 50, lineHeight: 1 }}>{gite.name}</div>
                        <div style={{ fontSize: 13, marginTop: 4, opacity: 0.9 }}>{gite.tagline}</div>
                    </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr 1fr" : "repeat(4, 1fr)", gap: 8 }}>
                    {TABS.slice(1).map((t) => (
                        <button key={t.id} onClick={() => setTab(t.id)} className="tm-tile" style={{ ...card, border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8, textAlign: "left", fontFamily: "Montserrat, sans-serif" }}>
                            <span style={{ width: 34, height: 34, borderRadius: 999, background: paper, display: "flex", alignItems: "center", justifyContent: "center" }}><TabIcon id={t.id} color={dark} /></span>
                            <span style={{ fontSize: 13, fontWeight: 600, color: dark }}>{t.label}</span>
                        </button>
                    ))}
                </div>
            </div>
        )
    }

    const app = (
        <div style={{ position: "absolute", inset: 0, background: paper, display: "flex", flexDirection: narrow ? "column" : "row", fontFamily: "Montserrat, sans-serif" }}>
            {!narrow ? (
                <div style={{ width: 96, background: dark, display: "flex", flexDirection: "column", alignItems: "center", padding: "34px 0 18px", gap: 6 }}>
                    {TABS.map((t) => (
                        <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined} className="tm-side" style={{ width: 76, border: "none", cursor: "pointer", borderRadius: 14, padding: "10px 0", background: tab === t.id ? "rgba(255,255,255,0.14)" : "transparent", color: light, display: "flex", flexDirection: "column", alignItems: "center", gap: 5, fontFamily: "Montserrat, sans-serif", fontSize: 10, fontWeight: 600, letterSpacing: "0.04em" }}>
                            <TabIcon id={t.id} color={light} />{t.label}
                        </button>
                    ))}
                </div>
            ) : null}
            <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}>
                <div style={{ height: 24, flex: "0 0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 18px", fontSize: 11, fontWeight: 600, color: dark }}>
                    <span>{time}</span><StatusIcons color={dark} h={10} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: narrow ? "6px 14px 12px" : "6px 22px 14px", borderBottom: "1px solid rgba(99,69,67,0.12)", flexWrap: "wrap" }}>
                    <span style={{ fontFamily: "Marcellus, serif", fontSize: 12, letterSpacing: "0.16em", textTransform: "uppercase", color: dark }}>Gîtes de Neaufles</span>
                    <div style={{ display: "flex", gap: 4, background: "rgba(99,69,67,0.08)", borderRadius: 999, padding: 3 }}>
                        {list.map((it, i) => (
                            <button key={i} onClick={() => setG(i)} style={{ border: "none", cursor: "pointer", borderRadius: 999, padding: narrow ? "6px 9px" : "6px 12px", fontFamily: "Montserrat, sans-serif", fontSize: narrow ? 10 : 11, fontWeight: 600, background: g === i ? dark : "transparent", color: g === i ? light : dark, transition: "background .25s, color .25s" }}>{it.name}</button>
                        ))}
                    </div>
                </div>
                <div ref={appRef} className="tm-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: narrow ? 14 : 22 }}>
                    <div key={tab + "-" + g} className="tm-swap" style={{ minHeight: "100%" }}>{screen()}</div>
                </div>
                {narrow ? (
                    <div style={{ display: "flex", justifyContent: "space-around", background: dark, padding: "8px 4px 14px" }}>
                        {TABS.map((t) => (
                            <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined} style={{ border: "none", cursor: "pointer", background: tab === t.id ? "rgba(255,255,255,0.14)" : "transparent", borderRadius: 10, padding: "6px 4px", color: light, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, fontFamily: "Montserrat, sans-serif", fontSize: 9.5, fontWeight: 600 }}>
                                <TabIcon id={t.id} color={light} />{t.label}
                            </button>
                        ))}
                    </div>
                ) : null}
            </div>
            <button aria-label="Revenir à l'accueil de la tablette" onClick={() => setTab("accueil")} style={{ position: "absolute", left: "50%", bottom: 5, transform: "translateX(-50%)", width: Math.min(140, sw * 0.28), height: 5, borderRadius: 9, border: "none", padding: 0, background: narrow ? "rgba(235,230,215,0.7)" : "rgba(99,69,67,0.35)", cursor: "pointer" }} />
        </div>
    )

    // ---------- Écran de veille ----------
    const u = D.portrait ? sw / 100 : sh / 100
    const lock = (
        <motion.div
            aria-hidden={unlocked}
            initial={false}
            animate={{ opacity: unlocked ? 0 : 1, y: unlocked ? -sh * 0.05 : 0 }}
            transition={{ duration: unlocked ? 0.55 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => { if (isOpen) setUnlocked(true) }}
            style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#2a1d1b", color: light, pointerEvents: unlocked ? "none" : "auto", fontFamily: "Montserrat, sans-serif" }}
        >
            {list.map((it, i) => (
                <div key={i} className={"tm-lockimg" + (i === g ? " on" : "")} style={{ position: "absolute", inset: 0, backgroundImage: "url(" + sized(srcOf(it.image), 1024) + ")", backgroundSize: "cover", backgroundPosition: "center" }} />
            ))}
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(30,20,18,0.55) 0%, rgba(30,20,18,0.05) 38%, rgba(30,20,18,0.1) 55%, rgba(30,20,18,0.8) 100%)" }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: u * 6, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 " + u * 3 + "px", fontSize: u * 2.2, fontWeight: 600 }}>
                <span style={{ fontFamily: "Marcellus, serif", letterSpacing: "0.14em", textTransform: "uppercase" }}>Gîtes de Neaufles</span>
                <StatusIcons color={light} h={u * 2.1} />
            </div>
            <div style={{ position: "absolute", left: 0, right: 0, top: D.portrait ? u * 13 : u * 9, textAlign: "center", textShadow: "0 2px 24px rgba(20,12,10,0.35)" }}>
                <div style={{ fontSize: u * (D.portrait ? 4.2 : 3.4), fontWeight: 500, letterSpacing: "0.02em", opacity: 0.92 }}>{date}</div>
                <div style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 500, fontSize: u * (D.portrait ? 26 : 22), lineHeight: 0.95, letterSpacing: "-0.01em" }}>{time}</div>
            </div>
            <div style={{ position: "absolute", left: u * 4, right: u * 4, bottom: u * (D.portrait ? 6 : 5), display: "flex", flexDirection: D.portrait ? "column" : "row", alignItems: D.portrait ? "flex-start" : "flex-end", justifyContent: "space-between", gap: u * 3 }}>
                <div key={g} className="tm-lockname">
                    <div style={{ fontSize: u * (D.portrait ? 3 : 2.3), letterSpacing: "0.18em", textTransform: "uppercase", opacity: 0.85 }}>Bienvenue à</div>
                    <div style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: u * (D.portrait ? 11 : 8), lineHeight: 1 }}>{gite.name}</div>
                    <div style={{ fontSize: u * (D.portrait ? 3.4 : 2.4), marginTop: u * 0.6, opacity: 0.9 }}>{gite.tagline}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: D.portrait ? "flex-start" : "flex-end", gap: u * 1.8 }}>
                    <span className="tm-pill" style={{ display: "inline-flex", alignItems: "center", gap: u * 1.4, padding: u * 1.3 + "px " + u * 2.4 + "px", borderRadius: 999, background: "rgba(235,230,215,0.16)", border: "1px solid rgba(235,230,215,0.4)", fontSize: u * (D.portrait ? 3.1 : 2.3), fontWeight: 600, letterSpacing: "0.08em", whiteSpace: "nowrap" }}>
                        <span className="tm-dot" style={{ width: u * 1.4, height: u * 1.4 }} />Touchez pour ouvrir
                    </span>
                    <span style={{ display: "flex", gap: u * 0.9 }}>
                        {list.map((_, i) => <span key={i} style={{ width: i === g ? u * 3.2 : u * 1, height: u * 1, borderRadius: 9, background: i === g ? light : "rgba(235,230,215,0.45)", transition: "width .5s, background .5s" }} />)}
                    </span>
                </div>
            </div>
        </motion.div>
    )

    // ---------- La tablette ----------
    const wallShadow = "0 2px 3px rgba(28,16,12,0.5), 0 0 0 1px rgba(28,16,12,0.08), " + D.w * 0.012 + "px " + D.w * 0.022 + "px " + D.w * 0.03 + "px rgba(48,28,18,0.32), " + D.w * 0.035 + "px " + D.w * 0.065 + "px " + D.w * 0.11 + "px rgba(48,28,18,0.3)"
    const handShadow = "0 2px 3px rgba(10,6,4,0.4), 0 40px 90px rgba(10,6,4,0.55), 0 12px 30px rgba(10,6,4,0.35)"
    const device = (
        <motion.div
            className={"tm-device" + (fine && zoom === "wall" ? " tm-hover" : "")}
            role={floating ? "dialog" : undefined}
            aria-modal={floating ? true : undefined}
            aria-label={floating ? "Tablette du gîte" : undefined}
            style={{
                position: floating ? "fixed" : "absolute", left: 0, top: 0, x, y, scale, transformOrigin: "0 0",
                width: D.w, height: D.h, zIndex: floating ? 1001 : 1, borderRadius: D.radius, padding: D.rim, boxSizing: "border-box",
                background: "linear-gradient(140deg, #d9d2c8 0%, #8f877e 14%, #4e4842 46%, #2f2b28 70%, #6f675f 90%, #bdb5aa 100%)",
                boxShadow: floating ? handShadow : wallShadow, transition: "box-shadow 0.9s cubic-bezier(.76,0,.24,1)", willChange: floating ? "transform" : undefined,
            }}
        >
            <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: D.radius - D.rim, padding: D.bezel, boxSizing: "border-box", background: "radial-gradient(120% 90% at 30% 0%, #1d1b1a 0%, #0b0a0a 60%)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.07), inset 0 1px 1px rgba(255,255,255,0.14)" }}>
                <span aria-hidden="true" style={{ position: "absolute", left: "50%", top: D.bezel / 2, width: Math.max(5, D.bezel * 0.26), height: Math.max(5, D.bezel * 0.26), transform: "translate(-50%, -50%)", borderRadius: 99, background: "radial-gradient(circle at 35% 35%, #3b4a5e 0%, #0d1218 55%, #000 100%)", boxShadow: "0 0 0 1px rgba(255,255,255,0.06)" }} />
                <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: Math.max(6, D.radius - D.rim - D.bezel * 0.7), overflow: "hidden", background: "#000", isolation: "isolate" }}>
                    {app}
                    {lock}
                    <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "#050404", opacity: screenOn ? 0 : 1, transition: "opacity .9s ease .1s", pointerEvents: "none" }} />
                    <motion.div aria-hidden="true" style={{ position: "absolute", inset: "-20% -40%", x: glareX, background: "linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,250,240,0.16) 41%, rgba(255,255,255,0.04) 47%, rgba(255,255,255,0) 56%)", opacity: isOpen ? 0.25 : 1, transition: "opacity .6s", pointerEvents: "none" }} />
                    <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 35%)", pointerEvents: "none", opacity: isOpen ? 0.3 : 1 }} />
                </div>
            </div>
            {zoom === "wall" ? (
                <button ref={openBtnRef} onClick={open} aria-label="Ouvrir la tablette du gîte et l'essayer" style={{ position: "absolute", inset: 0, border: "none", background: "transparent", cursor: "zoom-in", borderRadius: D.radius, padding: 0 }} />
            ) : null}
        </motion.div>
    )

    return (
        <section ref={rootRef} aria-labelledby="tm-title" style={{ position: "relative", width: "100%", overflow: "clip", fontFamily: "Montserrat, sans-serif", background: "#DCD1BC", boxSizing: "border-box" }}>
            <style>{CSS}</style>
            {/* Le mur : enduit à la chaux, lumière d'une fenêtre, plinthe. */}
            <motion.div aria-hidden="true" style={{ position: "absolute", inset: "-6%", scale: camScale, transformOrigin: "50% 62%" }}>
                <div style={{ position: "absolute", inset: 0, background: "radial-gradient(70% 60% at 50% 45%, #E9E0CD 0%, #DDD2BD 45%, #C9BBA0 100%)" }} />
                <div style={{ position: "absolute", inset: 0, backgroundImage: WALL_MOTTLE, backgroundSize: "900px 900px", opacity: 0.55 }} />
                <div style={{ position: "absolute", inset: 0, backgroundImage: WALL_NOISE, backgroundSize: "240px 240px", opacity: 0.35 }} />
                <motion.div className={reduce ? undefined : "tm-sun"} style={{ position: "absolute", left: w < 760 ? "-30%" : "-8%", top: "-12%", width: w < 760 ? "120%" : "62%", height: "95%", x: lightX, skewX: -24, filter: "blur(" + (w < 760 ? 14 : 22) + "px)", display: "grid", gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr", gap: w < 760 ? 14 : 26, padding: 10, opacity: 0.55 }}>
                    {[0, 1, 2, 3].map((i) => <span key={i} style={{ background: "linear-gradient(180deg, rgba(255,246,226,0.95), rgba(255,240,210,0.55))", borderRadius: 4 }} />)}
                </motion.div>
                <div style={{ position: "absolute", left: 0, right: 0, bottom: "6%", height: 46, background: "linear-gradient(180deg, #CDBFA4 0%, #BFAF92 60%, #A89878 100%)", boxShadow: "0 -1px 0 rgba(255,255,255,0.35), 0 -10px 24px rgba(60,40,28,0.12)" }} />
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "6%", background: "linear-gradient(180deg, #8C735E, #6E5847)" }} />
            </motion.div>
            <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "radial-gradient(90% 80% at 50% 50%, rgba(0,0,0,0) 55%, rgba(60,40,28,0.22) 100%)", pointerEvents: "none" }} />

            <div style={{ position: "relative", padding: w < 760 ? "84px 20px 110px" : w < 1200 ? "104px 32px 130px" : "128px 40px 150px", display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ textAlign: "center", maxWidth: 760, marginBottom: w < 760 ? 40 : 64 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, letterSpacing: "0.3em", textTransform: "uppercase", color: dark, marginBottom: 16 }}>{eyebrow}</div>
                    <h2 id="tm-title" style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 500, fontSize: w < 540 ? 36 : w < 640 ? 38 : w < 810 ? 42 : w < 1200 ? 48 : 56, lineHeight: 1.06, letterSpacing: "-0.01em", color: dark, margin: 0, textWrap: "balance" as any }}>{title}</h2>
                    <p style={{ fontSize: w < 640 ? 16 : 18, lineHeight: 1.7, color: dark, opacity: 0.9, margin: "18px auto 0", maxWidth: 600 }}>{subtitle}</p>
                </div>

                <div ref={slotRef} style={{ position: "relative", width: inlineW, height: inlineH }}>
                    <div aria-hidden="true" style={{ position: "absolute", inset: "-22% -30%", background: "radial-gradient(50% 50% at 50% 50%, rgba(255,236,205,0.55), rgba(255,236,205,0) 70%)", opacity: screenOn && zoom === "wall" ? 1 : 0, transition: "opacity 1.6s ease .3s", pointerEvents: "none" }} />
                    <div aria-hidden="true" style={{ position: "absolute", left: "50%", top: -inlineW * 0.012, width: inlineW * 0.16, height: inlineW * 0.024, transform: "translateX(-50%)", borderRadius: 4, background: "linear-gradient(180deg, #6d665f, #3e3935)", boxShadow: "0 2px 4px rgba(30,18,12,0.35)" }} />
                    {device}
                </div>

                <div className="tm-hint" style={{ textAlign: "center", justifyContent: "center", marginTop: w < 760 ? 30 : 40, opacity: zoom === "wall" ? 1 : 0, transition: "opacity .4s", color: dark }}>
                    <span className="tm-finger" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={dark} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11V5a1.5 1.5 0 0 1 3 0v6" /><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2" /><path d="M15 11a1.5 1.5 0 0 1 3 0v3.5a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.6-2.2L4.4 15.4a1.5 1.5 0 0 1 2.3-1.9L9 16" /></svg>
                    </span>
                    {fine ? "Cliquez sur la tablette pour l’essayer" : "Touchez la tablette pour l’essayer"}
                </div>
            </div>

            {/* Fond sombre pendant l'utilisation : un clic à côté remet la tablette au mur. */}
            <motion.div
                aria-hidden="true"
                initial={false}
                animate={{ opacity: floating && zoom !== "closing" ? 1 : 0 }}
                transition={{ duration: zoom === "closing" ? 0.8 : 0.9, ease: CAMERA }}
                onClick={close}
                style={{ position: "fixed", inset: 0, zIndex: 1000, pointerEvents: isOpen ? "auto" : "none", visibility: floating ? "visible" : "hidden", background: "radial-gradient(80% 70% at 50% 55%, rgba(52,34,30,0.72), rgba(22,14,12,0.92))", backdropFilter: w >= 760 ? "blur(6px)" : undefined, WebkitBackdropFilter: w >= 760 ? "blur(6px)" : undefined }}
            />
            <motion.button
                ref={closeBtnRef}
                onClick={close}
                initial={false}
                animate={{ opacity: isOpen ? 1 : 0, y: isOpen ? 0 : -10 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="tm-close"
                style={{ position: "fixed", top: 14, left: "50%", marginLeft: -88, width: 176, zIndex: 1002, pointerEvents: isOpen ? "auto" : "none", visibility: floating ? "visible" : "hidden" }}
            >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                Remettre au mur
            </motion.button>
        </section>
    )
}

const CSS =
    ".tm-device{will-change:auto}" +
    ".tm-hover{transition:filter .4s}.tm-hover:hover{filter:brightness(1.04)}" +
    ".tm-lockimg{opacity:0;transform:scale(1.08);transition:opacity 1.4s ease, transform 7s linear}.tm-lockimg.on{opacity:1;transform:scale(1)}" +
    "@keyframes tmName{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}.tm-lockname{animation:tmName .9s cubic-bezier(.22,1,.36,1) both}" +
    "@keyframes tmDot{0%{box-shadow:0 0 0 0 rgba(235,230,215,.7)}70%{box-shadow:0 0 0 .9em rgba(235,230,215,0)}100%{box-shadow:0 0 0 0 rgba(235,230,215,0)}}" +
    ".tm-dot{display:inline-block;border-radius:99px;background:#EBE6D7;animation:tmDot 1.8s ease-out infinite}" +
    "@keyframes tmSwap{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}.tm-swap{animation:tmSwap .45s cubic-bezier(.22,1,.36,1) both}" +
    ".tm-tile{transition:transform .25s cubic-bezier(.22,1,.36,1), box-shadow .25s}@media (hover:hover){.tm-tile:hover{transform:translateY(-2px);box-shadow:0 1px 0 rgba(0,0,0,.04),0 12px 24px rgba(60,40,38,.14)!important}.tm-side:hover{background:rgba(255,255,255,.08)!important}}" +
    ".tm-scroll{scrollbar-width:thin;scrollbar-color:rgba(99,69,67,.25) transparent}" +
    ".tm-hint{display:inline-flex;align-items:center;gap:10px;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase}" +
    "@keyframes tmTap{0%,100%{transform:translateY(0) scale(1)}40%{transform:translateY(-3px) scale(1)}55%{transform:translateY(1px) scale(.92)}70%{transform:translateY(0) scale(1)}}.tm-finger{display:inline-flex;animation:tmTap 2.2s ease-in-out infinite}" +
    "@keyframes tmSun{0%,100%{opacity:.55}45%{opacity:.42}60%{opacity:.6}}.tm-sun{animation:tmSun 14s ease-in-out infinite}" +
    ".tm-close{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;border-radius:999px;border:1px solid rgba(235,230,215,.35);background:rgba(235,230,215,.14);color:#EBE6D7;font-family:Montserrat,sans-serif;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:background .25s}" +
    "@media (hover:hover){.tm-close:hover{background:rgba(235,230,215,.26)}}" +
    "@media (prefers-reduced-motion: reduce){.tm-lockimg,.tm-lockname,.tm-dot,.tm-swap,.tm-finger,.tm-sun{animation:none!important;transition:none!important}}"
