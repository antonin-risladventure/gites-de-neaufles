import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType } from "framer"
import { motion, useScroll, useTransform } from "framer-motion"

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

const TABS = [
    { id: "accueil", label: "Accueil" },
    { id: "gite", label: "Mon gîte" },
    { id: "faire", label: "À faire" },
    { id: "restos", label: "Restaurants" },
    { id: "contact", label: "Contact" },
]

function TabIcon({ id, color }) {
    const p = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
    if (id === "accueil") return <svg {...p}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></svg>
    if (id === "gite") return <svg {...p}><path d="M4 20V9l8-5 8 5v11" /><path d="M9 20v-6h6v6" /></svg>
    if (id === "faire") return <svg {...p}><path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 16-9 0 12-4 16-9 16z" /><path d="M4 20c4-4 7-7 11-10" /></svg>
    if (id === "restos") return <svg {...p}><path d="M7 3v8a2 2 0 0 0 2 2v8" /><path d="M5 3v6a2 2 0 0 0 2 2" /><path d="M11 3v6a2 2 0 0 1-2 2" /><path d="M17 21V3c-2 1-3 4-3 7 0 2 1 3 3 3" /></svg>
    return <svg {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>
}

/**
 * Section « une tablette dans chaque gîte » : la tablette se redresse au défilement
 * et son écran est un vrai petit guide interactif du gîte.
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1200
 */
export default function TabletteGites(props) {
    const { eyebrow, title, subtitle, gites, activities, restaurants, phone, phone2, email, dark, light, paper, accent } = props
    const ref = useRef<HTMLDivElement>(null)
    const [w, setW] = useState(1200)
    const [g, setG] = useState(0)
    const [tab, setTab] = useState("accueil")

    useEffect(() => {
        const el = ref.current
        if (!el) return
        const ro = new ResizeObserver((e) => setW(e[0].contentRect.width))
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    const mobile = w < 760
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
    const rotate = useTransform(scrollYProgress, [0.05, 0.45], mobile ? [10, 0] : [22, 0])
    const scale = useTransform(scrollYProgress, [0.05, 0.45], mobile ? [0.86, 1] : [1.06, 1])
    const lift = useTransform(scrollYProgress, [0.05, 0.45], [0, mobile ? -30 : -80])

    const list = (gites || []) as any[]
    const gite = list[g] || {}
    const eq = String(gite.equipments || "").split("\n").map((x) => x.trim()).filter(Boolean)
    const acts = (activities || []) as any[]
    const restos = (restaurants || []) as any[]
    const photo = sized(srcOf(gite.image), 1024)

    const card: React.CSSProperties = { background: "#fff", borderRadius: 14, padding: mobile ? "12px 14px" : "14px 16px", boxShadow: "0 1px 0 rgba(0,0,0,0.04), 0 6px 16px rgba(60,40,38,0.08)" }
    const h3: React.CSSProperties = { fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: mobile ? 24 : 30, margin: "0 0 12px", color: dark, lineHeight: 1.05 }

    const screen = () => {
        if (tab === "gite") {
            return (
                <div>
                    <h3 style={h3}>{gite.name}</h3>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                        {[gite.guests + " voyageurs", gite.bedrooms + " chambres", gite.bathrooms + " salles de bain"].map((t, i) => (
                            <span key={i} style={{ background: dark, color: light, borderRadius: 999, padding: "6px 12px", fontSize: 11, fontWeight: 600, letterSpacing: "0.06em" }}>{t}</span>
                        ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1fr", gap: 8 }}>
                        {eq.map((e, i) => (
                            <div key={i} style={{ ...card, display: "flex", gap: 10, alignItems: "flex-start", fontSize: 12.5, color: dark, padding: "10px 12px" }}>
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
                <div>
                    <h3 style={h3}>{tab === "faire" ? "À faire autour de vous" : "Où manger ?"}</h3>
                    <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr" : "1fr 1fr", gap: 8 }}>
                        {items.map((a, i) => (
                            <a key={i} href={a.link || undefined} target="_blank" rel="noopener" style={{ ...card, display: "flex", gap: 12, alignItems: "center", textDecoration: "none", color: dark, padding: 8 }}>
                                <span style={{ flex: "0 0 auto", width: 52, height: 52, borderRadius: 10, backgroundColor: paper, backgroundImage: srcOf(a.image) ? "url(" + sized(srcOf(a.image), 512) + ")" : undefined, backgroundSize: "cover", backgroundPosition: "center" }} />
                                <span style={{ minWidth: 0, flex: 1 }}>
                                    <span style={{ display: "block", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.title}</span>
                                    <span style={{ display: "block", fontSize: 11.5, opacity: 0.75 }}>{[a.distance, a.phone].filter(Boolean).join(" · ")}</span>
                                </span>
                            </a>
                        ))}
                    </div>
                </div>
            )
        }
        if (tab === "contact") {
            const btn = (label: string, sub: string, href: string) => (
                <a href={href} style={{ ...card, display: "flex", justifyContent: "space-between", alignItems: "center", textDecoration: "none", color: dark }}>
                    <span><span style={{ display: "block", fontSize: 10.5, letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.7 }}>{sub}</span><span style={{ fontSize: 15, fontWeight: 600 }}>{label}</span></span>
                    <span style={{ width: 38, height: 38, borderRadius: 999, background: dark, color: light, display: "flex", alignItems: "center", justifyContent: "center" }}>→</span>
                </a>
            )
            return (
                <div style={{ maxWidth: 440 }}>
                    <h3 style={h3}>Une question pendant votre séjour ?</h3>
                    <p style={{ fontSize: 13.5, lineHeight: 1.55, color: dark, opacity: 0.85, margin: "0 0 16px" }}>Nous sommes joignables par téléphone ou par e-mail, avant comme pendant votre séjour.</p>
                    <div style={{ display: "grid", gap: 10 }}>
                        {phone ? btn(phone, "Appeler", "tel:" + phone.replace(/\s/g, "")) : null}
                            {phone2 ? btn(phone2, "Appeler", "tel:" + phone2.replace(/\s/g, "")) : null}
                        {email ? btn(email, "Écrire", "mailto:" + email) : null}
                    </div>
                </div>
            )
        }
        return (
            <div style={{ display: "flex", flexDirection: "column", gap: 12, height: "100%" }}>
                <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", minHeight: mobile ? 200 : 250, flex: mobile ? "0 0 auto" : 1, backgroundColor: dark, backgroundImage: photo ? "url(" + photo + ")" : undefined, backgroundSize: "cover", backgroundPosition: "center" }}>
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(40,26,24,0) 30%, rgba(40,26,24,0.85) 100%)" }} />
                    <div style={{ position: "absolute", left: 18, right: 18, bottom: 16, color: light }}>
                        <div style={{ fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", opacity: 0.85 }}>Bienvenue à</div>
                        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: mobile ? 34 : 46, lineHeight: 1 }}>{gite.name}</div>
                        <div style={{ fontSize: 13, marginTop: 4, opacity: 0.9 }}>{gite.tagline}</div>
                    </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: mobile ? "1fr 1fr" : "repeat(4, 1fr)", gap: 8 }}>
                    {TABS.slice(1).map((t) => (
                        <button key={t.id} onClick={() => setTab(t.id)} style={{ ...card, border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8, textAlign: "left", fontFamily: "Montserrat, sans-serif" }}>
                            <span style={{ width: 34, height: 34, borderRadius: 999, background: paper, display: "flex", alignItems: "center", justifyContent: "center" }}><TabIcon id={t.id} color={dark} /></span>
                            <span style={{ fontSize: 13, fontWeight: 600, color: dark }}>{t.label}</span>
                        </button>
                    ))}
                </div>
            </div>
        )
    }

    const tabletW = mobile ? Math.min(w - 32, 420) : Math.min(w - 40, 1000)
    const tabletH = mobile ? Math.round(tabletW * 1.5) : Math.round(tabletW * 0.68)

    return (
        <div ref={ref} style={{ width: "100%", fontFamily: "Montserrat, sans-serif", padding: mobile ? "70px 0 40px" : "120px 0 60px", perspective: 1000, boxSizing: "border-box" }}>
            <style>{"@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Marcellus&display=swap');"}</style>
            <motion.div style={{ y: lift, textAlign: "center", maxWidth: 760, margin: "0 auto", padding: "0 20px", marginBottom: mobile ? 30 : 56 }}>
                <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: dark, marginBottom: 14 }}>{eyebrow}</div>
                <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: mobile ? 42 : w < 1000 ? 58 : 72, lineHeight: 0.98, color: dark, margin: 0 }}>{title}</h2>
                <p style={{ fontSize: mobile ? 15 : 17, lineHeight: 1.6, color: dark, opacity: 0.85, margin: "18px auto 0", maxWidth: 600 }}>{subtitle}</p>
            </motion.div>

            <motion.div
                style={{
                    rotateX: rotate, scale, width: tabletW, height: tabletH, margin: "0 auto", padding: mobile ? 10 : 14, borderRadius: mobile ? 28 : 34,
                    background: "linear-gradient(160deg, #5a403e, #3a2826)", border: "3px solid #7a5d5a", boxSizing: "border-box",
                    boxShadow: "0 0 #0000004d, 0 9px 20px #0000004a, 0 37px 37px #00000042, 0 84px 50px #00000026, 0 149px 60px #0000000a, 0 233px 65px #00000003",
                    transformOrigin: "50% 0%",
                }}
            >
                <div style={{ width: "100%", height: "100%", borderRadius: mobile ? 18 : 22, overflow: "hidden", background: paper, display: "flex", flexDirection: mobile ? "column" : "row" }}>
                    {!mobile ? (
                        <div style={{ width: 92, background: dark, display: "flex", flexDirection: "column", alignItems: "center", padding: "18px 0", gap: 6 }}>
                            {TABS.map((t) => (
                                <button key={t.id} onClick={() => setTab(t.id)} style={{ width: 72, border: "none", cursor: "pointer", borderRadius: 14, padding: "10px 0", background: tab === t.id ? "rgba(255,255,255,0.14)" : "transparent", color: light, display: "flex", flexDirection: "column", alignItems: "center", gap: 5, fontFamily: "Montserrat, sans-serif", fontSize: 10, fontWeight: 600, letterSpacing: "0.04em" }}>
                                    <TabIcon id={t.id} color={light} />{t.label}
                                </button>
                            ))}
                        </div>
                    ) : null}
                    <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: mobile ? "12px 14px" : "14px 22px", borderBottom: "1px solid rgba(99,69,67,0.12)", flexWrap: "wrap" }}>
                            <span style={{ fontFamily: "Marcellus, serif", fontSize: 12, letterSpacing: "0.16em", textTransform: "uppercase", color: dark }}>Gîtes de Neaufles</span>
                            <div style={{ display: "flex", gap: 4, background: "rgba(99,69,67,0.08)", borderRadius: 999, padding: 3 }}>
                                {list.map((x, i) => (
                                    <button key={i} onClick={() => setG(i)} style={{ border: "none", cursor: "pointer", borderRadius: 999, padding: mobile ? "5px 9px" : "6px 12px", fontFamily: "Montserrat, sans-serif", fontSize: mobile ? 10 : 11, fontWeight: 600, background: g === i ? dark : "transparent", color: g === i ? light : dark }}>{x.name}</button>
                                ))}
                            </div>
                        </div>
                        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: mobile ? 14 : 22 }}>{screen()}</div>
                        {mobile ? (
                            <div style={{ display: "flex", justifyContent: "space-around", background: dark, padding: "8px 4px" }}>
                                {TABS.map((t) => (
                                    <button key={t.id} onClick={() => setTab(t.id)} style={{ border: "none", cursor: "pointer", background: tab === t.id ? "rgba(255,255,255,0.14)" : "transparent", borderRadius: 10, padding: "6px 4px", color: light, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, fontFamily: "Montserrat, sans-serif", fontSize: 9, fontWeight: 600 }}>
                                        <TabIcon id={t.id} color={light} />{t.label}
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </div>
            </motion.div>
        </div>
    )
}

const PLACE: any = {
    type: ControlType.Object,
    controls: {
        title: { type: ControlType.String, title: "Nom" },
        distance: { type: ControlType.String, title: "Trajet" },
        phone: { type: ControlType.String, title: "Téléphone" },
        image: { type: ControlType.ResponsiveImage, title: "Photo" },
        link: { type: ControlType.Link, title: "Lien" },
    },
}

TabletteGites.defaultProps = {
    eyebrow: "Sur place",
    title: "Une tablette dans chaque gîte",
    subtitle: "Infos du gîte, idées de sorties, bonnes tables et contact : tout est réuni sur la tablette qui vous attend à l’arrivée.",
    gites: [],
    activities: [],
    restaurants: [],
    phone: "07 50 28 80 07",
    phone2: "06 47 98 50 10",
    email: "cng27250@gmail.com",
    dark: "#634543",
    light: "#EBE6D7",
    paper: "#F3EFE6",
    accent: "#A6613C",
}

addPropertyControls(TabletteGites, {
    eyebrow: { type: ControlType.String, title: "Surtitre" },
    title: { type: ControlType.String, title: "Titre" },
    subtitle: { type: ControlType.String, title: "Texte", displayTextArea: true },
    gites: {
        type: ControlType.Array,
        title: "Gîtes",
        control: {
            type: ControlType.Object,
            controls: {
                name: { type: ControlType.String, title: "Nom" },
                tagline: { type: ControlType.String, title: "Accroche" },
                image: { type: ControlType.ResponsiveImage, title: "Photo" },
                guests: { type: ControlType.Number, title: "Voyageurs" },
                bedrooms: { type: ControlType.Number, title: "Chambres" },
                bathrooms: { type: ControlType.Number, title: "Salles de bain" },
                equipments: { type: ControlType.String, title: "Équipements", displayTextArea: true },
            },
        },
    },
    activities: { type: ControlType.Array, title: "À faire", control: PLACE },
    restaurants: { type: ControlType.Array, title: "Restaurants", control: PLACE },
    phone: { type: ControlType.String, title: "Téléphone" },
    phone2: { type: ControlType.String, title: "Téléphone 2" },
    email: { type: ControlType.String, title: "E-mail" },
    dark: { type: ControlType.Color, title: "Brun" },
    light: { type: ControlType.Color, title: "Clair" },
    paper: { type: ControlType.Color, title: "Fond écran" },
    accent: { type: ControlType.Color, title: "Accent" },
})
