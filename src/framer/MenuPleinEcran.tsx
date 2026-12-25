import * as React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget, Link } from "framer"

function srcOf(img: any): string {
    if (!img) return ""
    if (typeof img === "string") return img
    return img.src || ""
}
function sized(src: string, w: number): string {
    if (src && src.charAt(0) === "/" && src.indexOf("/images/") !== -1) return src.replace(/(-\d+)?\.webp$/, "-" + (w > 1024 ? 2048 : w > 512 ? 1024 : 512) + ".webp")
    if (!src || src.indexOf("framerusercontent.com/images/") < 0) return src
    return src.split("?")[0] + "?scale-down-to=" + w
}
function hrefOf(l: any): string {
    if (!l) return "/"
    if (typeof l === "string") return l
    return l.href || "/"
}

const CLOSED_START = "polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)"
const OPEN = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)"
const CLOSED_END = "polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)"
const EASE = "cubic-bezier(.77,0,.18,1)"
const OUT = "cubic-bezier(.22,1,.36,1)"

/**
 * Barre de menu + menu plein écran qui s'ouvre en balayant l'écran,
 * puis fait apparaître les liens, les gîtes et les contacts en cascade.
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 76
 */
export default function MenuPleinEcran(props) {
    const { brand, logo, links, gites, kicker, tagline, phone, phone2, email, place, ctaLabel, ctaLink, bar, ink, overlay, light, accent } = props
    const isPreview = RenderTarget.current() === RenderTarget.preview
    const [stage, setStage] = useState<"closed" | "open" | "closing">("closed")
    const [w, setW] = useState(1200)
    const busy = useRef(false)
    const timer = useRef<any>(0)
    const rootRef = useRef<HTMLDivElement>(null)
    const burgerRef = useRef<HTMLButtonElement>(null)
    const reduce = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches

    useLayoutEffect(() => {
        const el = rootRef.current
        if (!el) return
        setW(el.getBoundingClientRect().width)
        const ro = new ResizeObserver((e) => { const nw = Math.round(e[0].contentRect.width); setW((o) => (Math.abs(o - nw) > 1 ? nw : o)) })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    const lock = (on: boolean) => { document.documentElement.style.overflow = on ? "hidden" : "" }

    const openMenu = () => {
        if (busy.current) return
        busy.current = true
        lock(true)
        setStage("open")
        clearTimeout(timer.current)
        timer.current = setTimeout(() => { busy.current = false }, reduce ? 250 : 1350)
    }

    const closeMenu = (after?: () => void) => {
        if (stage !== "open") return
        busy.current = true
        setStage("closing")
        clearTimeout(timer.current)
        timer.current = setTimeout(() => {
            setStage("closed")
            busy.current = false
            lock(false)
            if (after) after()
            else if (burgerRef.current) burgerRef.current.focus()
        }, reduce ? 250 : 1200)
    }

    const toggle = () => { if (busy.current) return; if (stage === "open") closeMenu(); else if (stage === "closed") openMenu() }

    // Un clic sur un choix : la page se place sur la section sous le panneau, puis le panneau s'en va.
    const go = (e: any, href: string) => {
        const hashAt = href.indexOf("#")
        const id = hashAt >= 0 ? decodeURIComponent(href.slice(hashAt + 1)) : ""
        const target = id ? document.getElementById(id) : null
        const wasOpen = stage === "open"
        if (!target) {
            // Autre page : Framer s'occupe de la navigation, le menu se referme en même temps.
            if (wasOpen) { lock(false); closeMenu(() => {}) }
            return
        }
        e.preventDefault()
        e.stopPropagation()
        const barH = rootRef.current ? rootRef.current.getBoundingClientRect().height : 76
        lock(false)
        const y = target.getBoundingClientRect().top + window.scrollY - barH
        window.scrollTo({ top: Math.max(0, y), behavior: wasOpen ? "auto" : "smooth" })
        if (wasOpen) { lock(true); closeMenu(() => {}) }
    }

    useEffect(() => {
        if (stage !== "open") return
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeMenu() }
        document.addEventListener("keydown", onKey)
        return () => document.removeEventListener("keydown", onKey)
    }, [stage])

    useEffect(() => () => { clearTimeout(timer.current); lock(false) }, [])

    const mobile = w < 640
    const tablet = w < 1025
    const isOpen = stage === "open"
    const shown = stage !== "closed"
    const D = 0.95

    // Apparition en cascade des éléments du panneau.
    const reveal = (delay: number, from: string, dur?: number): React.CSSProperties => {
        if (stage === "closed") return { opacity: 0, transform: from, transition: "none" }
        if (reduce) return { opacity: 1, transform: "none", transition: "opacity .2s" }
        return { opacity: 1, transform: "none", transition: "opacity " + (dur || 0.8) + "s ease " + delay + "s, transform " + (dur || 0.8) + "s " + OUT + " " + delay + "s" }
    }

    const panelClip = stage === "open" ? OPEN : stage === "closing" ? CLOSED_END : CLOSED_START
    const panelTransition = reduce
        ? "opacity .2s ease"
        : stage === "open" ? "clip-path 1.15s " + EASE + " .15s" : stage === "closing" ? "clip-path 1.15s " + EASE : "none"

    const lightBar = shown && stage !== "closing"
    const barColor = lightBar ? light : ink
    const dLeft = isOpen ? ".7s" : stage === "closing" ? ".35s" : "0s"
    const dRight = isOpen ? ".7s" : stage === "closing" ? ".8s" : "0s"
    const pad = mobile ? 20 : tablet ? 28 : 40
    const logoSrc = srcOf(logo)
    const linkList = (links || []) as any[]
    const giteList = (gites || []) as any[]

    const char = (label: string) => label.split("").map((c, i) => (
        <span key={i} className="mpe-ch" style={{ transitionDelay: (i * 0.015).toFixed(3) + "s" }}>{c === " " ? " " : c}</span>
    ))

    return (
        <div ref={rootRef} style={{ position: "relative", width: "100%", height: "100%", fontFamily: "Montserrat, sans-serif" }}>
            <style>{"@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Marcellus&display=swap');" +
                ".mpe-roll{position:relative;display:inline-block;overflow:hidden;vertical-align:middle;line-height:1.08}" +
                ".mpe-ch{position:relative;display:inline-block;white-space:pre;text-shadow:0 1.2em currentColor;transition:transform .5s cubic-bezier(.625,.05,0,1)}" +
                "@media (hover:hover){.mpe-link:hover .mpe-ch,.mpe-link:focus-visible .mpe-ch{transform:translateY(-1.2em)}}" +
                ".mpe-link{color:" + light + ";text-decoration:none;transition:color .3s}@media (hover:hover){.mpe-link:hover{color:" + accent + "}}" +
                ".mpe-gite img{transition:transform .6s " + OUT + "}@media (hover:hover){.mpe-gite:hover img{transform:scale(1.06)}}" +
                ".mpe-cta{transition:transform .3s,background .3s}@media (hover:hover){.mpe-cta:hover{transform:translateY(-2px)}}" +
                "@media (prefers-reduced-motion: reduce){.mpe-ch{transition:none}}"}</style>

            <nav
                aria-label="Menu principal"
                style={{
                    position: "relative", zIndex: 2, height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "0 " + pad + "px", boxSizing: "border-box",
                    background: shown ? "transparent" : bar,
                    borderBottom: "1px solid " + (shown ? "transparent" : "rgba(99,69,67,0.10)"),
                    transition: "background .3s ease " + (isOpen ? ".55s" : "0s") + ", border-color .3s",
                }}
            >
                <span style={{ display: "contents" }} onClickCapture={(e) => go(e, "/")}><Link href="/"><a style={{ display: "flex", alignItems: "center", gap: 12, textDecoration: "none", color: barColor, transition: "color .3s ease " + dLeft }}>
                    {logoSrc ? (
                        <img src={logoSrc} alt="" style={{ height: mobile ? 18 : 20, width: "auto", filter: lightBar ? "brightness(0) invert(0.92) sepia(0.15)" : "none", transition: "filter .3s ease " + dLeft }} />
                    ) : null}
                    <span style={{ fontFamily: "Marcellus, serif", fontSize: mobile ? 15 : 17, letterSpacing: "0.14em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{brand}</span>
                </a></Link></span>
                <div style={{ display: "flex", alignItems: "center", gap: mobile ? 0 : 18 }}>
                    {mobile ? null : (
                        <span style={{ display: "contents" }} onClickCapture={(e) => go(e, hrefOf(ctaLink))}><Link href={hrefOf(ctaLink)}><a
                            className="mpe-cta"
                            style={{
                                padding: "13px 26px", borderRadius: 999, textDecoration: "none", fontSize: 12, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase",
                                background: lightBar ? light : ink, color: lightBar ? overlay : light, transition: "background .3s ease " + dRight + ", color .3s ease " + dRight,
                            }}
                        >
                            {ctaLabel}
                        </a></Link></span>
                    )}
                    <button
                        ref={burgerRef}
                        onClick={toggle}
                        aria-label={isOpen ? "Fermer le menu" : "Ouvrir le menu"}
                        aria-expanded={isOpen}
                        style={{ width: 44, height: 44, border: "none", background: "transparent", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, padding: 0 }}
                    >
                        {[0, 1, 2].map((i) => {
                            const t = isOpen
                                ? i === 0 ? "translateY(8px) rotate(45deg)" : i === 2 ? "translateY(-8px) rotate(-45deg)" : "scaleX(0)"
                                : "none"
                            return (
                                <span
                                    key={i}
                                    style={{
                                        display: "block", width: 26, height: 2, borderRadius: 2, background: barColor, transform: t, opacity: isOpen && i === 1 ? 0 : 1,
                                        transition: "transform .6s " + EASE + " .25s, opacity .4s ease .25s, background .3s ease " + dRight,
                                    }}
                                />
                            )
                        })}
                    </button>
                </div>
            </nav>

            {isPreview ? (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-hidden={!isOpen}
                    style={{
                        position: "fixed", inset: 0, zIndex: 1, background: overlay, overflowY: "auto",
                        clipPath: reduce ? OPEN : panelClip, WebkitClipPath: reduce ? OPEN : panelClip,
                        opacity: reduce ? (isOpen ? 1 : 0) : 1,
                        transition: panelTransition,
                        pointerEvents: isOpen ? "auto" : "none",
                        visibility: shown ? "visible" : "hidden",
                    }}
                >
                    <div
                        style={{
                            minHeight: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "space-between",
                            gap: tablet ? 40 : 32, padding: mobile ? "92px 22px 36px" : tablet ? "110px 40px 44px" : "120px 7vw 48px", color: light,
                            transform: stage === "closing" && !reduce ? "scale(0.92)" : "none", opacity: stage === "closing" && !reduce ? 0.5 : 1,
                            transformOrigin: "50% 50%", transition: stage === "closing" ? "transform .7s cubic-bezier(.55,0,1,.45), opacity .7s ease-in" : "none",
                        }}
                    >
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: accent, ...reveal(D, "translateY(-12px)", 0.6) }}>{kicker}</span>
                            <span style={{ fontSize: 14, opacity: 0.75, ...reveal(D + 0.08, "translateY(-12px)", 0.6) }}>{tagline}</span>
                        </div>

                        <div style={{ display: "flex", flexDirection: tablet ? "column" : "row", alignItems: tablet ? "flex-start" : "center", justifyContent: "space-between", gap: tablet ? 36 : 48 }}>
                            <div style={{ display: "flex", flexDirection: "column" }}>
                                {linkList.map((l, i) => (
                                    <div key={i} style={{ fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: mobile ? "13vw" : tablet ? "9vw" : "min(6.4vw, 96px)", letterSpacing: "-0.01em", ...reveal(D + i * 0.07, "translateY(30px)") }}>
                                        <span style={{ display: "contents" }} onClickCapture={(e) => go(e, hrefOf(l.href))}><Link href={hrefOf(l.href)}><a className="mpe-link" tabIndex={isOpen ? 0 : -1}>
                                            <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>{l.label}</span>
                                            <span className="mpe-roll" aria-hidden="true">{char(String(l.label || ""))}</span>
                                        </a></Link></span>
                                    </div>
                                ))}
                            </div>
                            <div style={{ display: "flex", gap: mobile ? 10 : 18, alignItems: "flex-end", width: tablet ? "100%" : "auto", overflowX: mobile ? "auto" : "visible" }}>
                                {giteList.map((g, i) => (
                                    <span key={i} style={{ display: "contents" }} onClickCapture={(e) => go(e, hrefOf(g.link))}><Link href={hrefOf(g.link)}><a
                                        className="mpe-gite"
                                        tabIndex={isOpen ? 0 : -1}
                                        style={{ display: "flex", flexDirection: "column", gap: 8, textDecoration: "none", color: light, flex: mobile ? "0 0 38vw" : "0 0 auto", ...reveal(D + 0.1 + i * 0.06, "scale(0.8)", 0.9) }}
                                    >
                                        <span style={{ display: "block", position: "relative", overflow: "hidden", borderRadius: mobile ? 8 : 12, width: mobile ? "38vw" : tablet ? "26vw" : "15vw", aspectRatio: "4 / 5", background: "rgba(0,0,0,0.15)" }}>
                                            {srcOf(g.image) ? <img src={sized(srcOf(g.image), 512)} alt={g.name || ""} loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : null}
                                        </span>
                                        <span style={{ fontFamily: "Marcellus, serif", fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase" }}>{g.name}</span>
                                    </a></Link></span>
                                ))}
                            </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: mobile ? "column" : "row", alignItems: mobile ? "flex-start" : "flex-end", justifyContent: "space-between", gap: 18 }}>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: mobile ? "10px 18px" : "10px 28px", fontSize: 14 }}>
                                {[phone, phone2].filter(Boolean).map((p: string, i) => (
                                    <a key={i} href={"tel:" + p.replace(/\s/g, "")} tabIndex={isOpen ? 0 : -1} style={{ color: light, textDecoration: "none", ...reveal(D + 0.2 + i * 0.06, "translateY(14px)", 0.5) }}>{p}</a>
                                ))}
                                {email ? <a href={"mailto:" + email} tabIndex={isOpen ? 0 : -1} style={{ color: light, textDecoration: "none", ...reveal(D + 0.32, "translateY(14px)", 0.5) }}>{email}</a> : null}
                                {mobile ? (
                                    <span style={{ display: "contents" }} onClickCapture={(e) => go(e, hrefOf(ctaLink))}><Link href={hrefOf(ctaLink)}><a tabIndex={isOpen ? 0 : -1} style={{ padding: "11px 22px", borderRadius: 999, background: light, color: overlay, textDecoration: "none", fontSize: 12, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", ...reveal(D + 0.38, "translateY(14px)", 0.5) }}>{ctaLabel}</a></Link></span>
                                ) : null}
                            </div>
                            <span style={{ fontSize: 13, opacity: 0.6, ...reveal(D + 0.25, "translateY(10px)", 0.5) }}>{place}</span>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    )
}

const LINK: any = { type: ControlType.Object, controls: { label: { type: ControlType.String, title: "Texte" }, href: { type: ControlType.Link, title: "Lien" } } }
const GITE: any = { type: ControlType.Object, controls: { name: { type: ControlType.String, title: "Nom" }, image: { type: ControlType.ResponsiveImage, title: "Photo" }, link: { type: ControlType.Link, title: "Lien" } } }

MenuPleinEcran.defaultProps = {
    brand: "Gîtes de Neaufles",
    links: [],
    gites: [],
    kicker: "Gîtes de charme · Normandie",
    tagline: "Trois maisons, trois piscines couvertes, à Neaufles-Auvergny.",
    phone: "07 50 28 80 07",
    phone2: "06 47 98 50 10",
    email: "cng27250@gmail.com",
    place: "Neaufles-Auvergny · Normandie",
    ctaLabel: "Réserver",
    ctaLink: "/#contact",
    bar: "#EBE6D7",
    ink: "#634543",
    overlay: "#634543",
    light: "#EBE6D7",
    accent: "#CAB88C",
}

addPropertyControls(MenuPleinEcran, {
    brand: { type: ControlType.String, title: "Nom" },
    logo: { type: ControlType.ResponsiveImage, title: "Logo" },
    links: { type: ControlType.Array, title: "Liens", control: LINK },
    gites: { type: ControlType.Array, title: "Gîtes", control: GITE },
    kicker: { type: ControlType.String, title: "Surtitre" },
    tagline: { type: ControlType.String, title: "Phrase" },
    phone: { type: ControlType.String, title: "Téléphone" },
    phone2: { type: ControlType.String, title: "Téléphone 2" },
    email: { type: ControlType.String, title: "E-mail" },
    place: { type: ControlType.String, title: "Lieu" },
    ctaLabel: { type: ControlType.String, title: "Bouton" },
    ctaLink: { type: ControlType.Link, title: "Lien bouton" },
    bar: { type: ControlType.Color, title: "Fond barre" },
    ink: { type: ControlType.Color, title: "Brun" },
    overlay: { type: ControlType.Color, title: "Fond menu" },
    light: { type: ControlType.Color, title: "Clair" },
    accent: { type: ControlType.Color, title: "Accent" },
})
