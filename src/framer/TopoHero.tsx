import * as React from "react"
import { useEffect, useRef, useState } from "react"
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

/**
 * Hero topographique : trois cartes photo des gîtes posées en 3D sur un plan
 * qui bascule doucement avec la souris, avec des courbes de niveau.
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */
export default function TopoHero(props) {
    const {
        brand, titleLine1, titleLine2,
        captionLine1, captionLine2, ctaLabel, ctaLink,
        image1, image2, image3, name1, name2, name3, link1, link2, link3,
        background, text, accent, ctaText, navOffset,
    } = props

    const rootRef = useRef<HTMLDivElement>(null)
    const planeRef = useRef<HTMLDivElement>(null)
    const cardsRef = useRef<(HTMLAnchorElement | null)[]>([])
    const [w, setW] = useState(1200)

    useEffect(() => {
        const root = rootRef.current
        if (!root) return
        const ro = new ResizeObserver((e) => setW(e[0].contentRect.width))
        ro.observe(root)
        return () => ro.disconnect()
    }, [])

    const mobile = w < 1000
    const [live, setLive] = useState(false)
    useEffect(() => {
        if (RenderTarget.current() !== RenderTarget.preview) return
        const go = () => setLive(true)
        if ((window as any).__gdnIntroActive) {
            window.addEventListener("gdn:intro-done", go, { once: true })
            return () => window.removeEventListener("gdn:intro-done", go)
        }
        go()
    }, [])

    const baseX = 50
    const baseZ = -20
    const depths = [30, 90, 150]

    useEffect(() => {
        const plane = planeRef.current
        if (!plane || mobile) return
        const reduce = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
        let raf = 0
        let tx = 0, ty = 0, cx = 0, cy = 0
        let started = false
        let t0 = 0

        if (RenderTarget.current() !== RenderTarget.preview) return

        plane.style.opacity = "0"
        plane.style.transform = "rotateX(85deg) rotateZ(0deg) scale(0.85)"
        let timer: any = 0
        let ready: any = 0
        const begin = () => {
        timer = setTimeout(() => {
            plane.style.transition = "opacity 2.2s cubic-bezier(0.16, 1, 0.3, 1), transform 2.2s cubic-bezier(0.16, 1, 0.3, 1)"
            plane.style.opacity = "1"
            plane.style.transform = "rotateX(" + baseX + "deg) rotateZ(" + baseZ + "deg) scale(1)"
        }, 250)
        ready = setTimeout(() => {
            plane.style.transition = "none"
            started = true
            t0 = performance.now()
        }, 2500)
        }
        const waiting = !!(window as any).__gdnIntroActive
        if (waiting) window.addEventListener("gdn:intro-done", begin, { once: true })
        else begin()

        const onMove = (ev: PointerEvent) => {
            if (ev.pointerType && ev.pointerType !== "mouse") return
            const r = rootRef.current ? rootRef.current.getBoundingClientRect() : null
            if (!r) return
            tx = (r.left + r.width / 2 - ev.clientX) / 30
            ty = (r.top + r.height / 2 - ev.clientY) / 30
        }
        window.addEventListener("pointermove", onMove)
        let onScreen = true
        const io = new IntersectionObserver((e) => {
            onScreen = e[0].isIntersecting
            if (onScreen && !raf) raf = requestAnimationFrame(tick)
        })
        if (rootRef.current) io.observe(rootRef.current)

        const tick = (now: number) => {
            if (started && !reduce) {
                const idle = (now - t0) / 1000
                const ix = Math.sin(idle * 0.35) * 5
                const iy = Math.cos(idle * 0.28) * 3
                cx += (tx + ix - cx) * 0.06
                cy += (ty + iy - cy) * 0.06
                plane.style.transform = "rotateX(" + (baseX + cy / 2) + "deg) rotateZ(" + (baseZ + cx / 2) + "deg)"
                cardsRef.current.forEach((el, i) => {
                    if (!el) return
                    el.style.transform = "translateZ(" + depths[i] + "px) translate(" + cx * (i + 1) * 0.25 + "px, " + cy * (i + 1) * 0.25 + "px)"
                })
            }
            raf = onScreen ? requestAnimationFrame(tick) : 0
        }
        raf = requestAnimationFrame(tick)

        return () => {
            clearTimeout(timer)
            clearTimeout(ready)
            cancelAnimationFrame(raf)
            window.removeEventListener("pointermove", onMove)
            io.disconnect()
            window.removeEventListener("gdn:intro-done", begin)
        }
    }, [mobile])

    const pad = mobile ? 24 : 64
    const grainId = "topo-grain-" + React.useId().replace(/:/g, "")
    const mono = "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace"

    const cards = [
        { src: sized(srcOf(image1), 512), name: name1, link: link1, left: "4%", top: "18%" },
        { src: sized(srcOf(image2), 512), name: name2, link: link2, left: "36%", top: "6%" },
        { src: sized(srcOf(image3), 512), name: name3, link: link3, left: "68%", top: "20%" },
    ]
    const cardW = "28%"

    if (mobile) {
        const fan = [
            { x: -58, y: 6, r: -9, z: 1 },
            { x: 0, y: -6, r: 0, z: 3 },
            { x: 58, y: 6, r: 9, z: 2 },
        ]
        return (
            <div ref={rootRef} style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: background, color: text, fontFamily: "Montserrat, sans-serif", display: "flex", flexDirection: "column", padding: (navOffset + 22) + "px 22px 26px", boxSizing: "border-box" }}>
                <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
                    <filter id={grainId}><feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves={3} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
                </svg>
                <div className={live ? "topo-m-rings" : undefined} style={{ position: "absolute", left: "-40%", right: "-40%", top: "30%", bottom: "-30%", backgroundImage: "repeating-radial-gradient(circle at 50% 50%, transparent 0, transparent 30px, " + accent + " 31px, transparent 32px)", opacity: 0.22, pointerEvents: "none" }} />
                <div className={live ? "topo-m-in" : undefined} style={{ position: "relative", fontFamily: "Marcellus, serif", letterSpacing: "0.14em", fontSize: 11, textTransform: "uppercase", opacity: 0.9 }}>{brand}</div>
                <h1 className={live ? "topo-m-in" : undefined} style={{ position: "relative", margin: "14px 0 0", fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, fontSize: "clamp(2.9rem, 14vw, 4.4rem)", lineHeight: 0.95, letterSpacing: "-0.02em", textShadow: "0 8px 30px rgba(0,0,0,0.35)", animationDelay: "0.1s" }}>
                    {titleLine1}<br />{titleLine2}
                </h1>
                {captionLine2 ? <div className={live ? "topo-m-in" : undefined} style={{ position: "relative", marginTop: 12, fontSize: 14, lineHeight: 1.5, opacity: 0.85, animationDelay: "0.2s" }}>{captionLine2}</div> : null}
                <div style={{ position: "relative", flex: 1, minHeight: 210 }}>
                    {cards.map((c, i) => (
                        <a key={i} href={c.link || undefined} style={{ position: "absolute", left: "50%", top: "50%", width: "min(40vw, 230px)", aspectRatio: "3 / 4", zIndex: fan[i].z, transform: "translate(-50%, -50%) translate(" + fan[i].x + "%, " + fan[i].y + "%) rotate(" + fan[i].r + "deg)", textDecoration: "none", color: text }}>
                            <div className={live ? "topo-m-card" : undefined} style={{ position: "absolute", inset: 0, animationDelay: (0.3 + i * 0.15) + "s, " + (1.4 + i * 0.6) + "s" }}>
                                <div style={{ position: "absolute", inset: 0, borderRadius: 12, overflow: "hidden", backgroundColor: "rgba(0,0,0,0.2)", backgroundImage: c.src ? "url(" + c.src + ")" : undefined, backgroundSize: "cover", backgroundPosition: "center", border: "3px solid " + text, boxShadow: "0 22px 40px rgba(0,0,0,0.45)" }} />
                                {c.name ? <div style={{ position: "absolute", left: 3, right: 3, bottom: 3, padding: "22px 6px 8px", borderRadius: "0 0 9px 9px", background: "linear-gradient(180deg, rgba(40,26,24,0), rgba(40,26,24,0.75))", textAlign: "center", fontFamily: "Marcellus, serif", fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", whiteSpace: "nowrap" }}>{c.name}</div> : null}
                            </div>
                        </a>
                    ))}
                </div>
                <a href={ctaLink} className={live ? "topo-m-in" : undefined} style={{ position: "relative", alignSelf: "stretch", textAlign: "center", background: text, color: ctaText, padding: "16px 24px", textDecoration: "none", fontWeight: 600, fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", clipPath: "polygon(0 0, 100% 0, 100% 70%, 94% 100%, 0 100%)", animationDelay: "0.8s" }}>{ctaLabel}</a>
                <style>{"@keyframes topoMIn{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}" +
                    "@keyframes topoMCard{from{opacity:0;transform:translateY(40px) scale(0.9)}to{opacity:1;transform:none}}" +
                    "@keyframes topoMFloat{0%,100%{translate:0 0}50%{translate:0 -6px}}" +
                    "@keyframes topoMRings{from{transform:scale(1)}to{transform:scale(1.08)}}" +
                    ".topo-m-in{animation:topoMIn .9s cubic-bezier(0.16,1,0.3,1) both}" +
                    ".topo-m-card{animation:topoMCard 1s cubic-bezier(0.16,1,0.3,1) both, topoMFloat 4.5s ease-in-out infinite}" +
                    ".topo-m-rings{animation:topoMRings 9s ease-in-out infinite alternate}" +
                    "@media (prefers-reduced-motion: reduce){.topo-m-in,.topo-m-card,.topo-m-rings{animation:none}}"}</style>
            </div>
        )
    }

    return (
        <div
            ref={rootRef}
            style={{
                position: "relative", width: "100%", height: "100%", overflow: "hidden",
                background: background, color: text, fontFamily: "Montserrat, sans-serif",
            }}
        >
            <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
                <filter id={grainId}>
                    <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves={3} stitchTiles="stitch" />
                    <feColorMatrix type="saturate" values="0" />
                </filter>
            </svg>
            <div style={{ position: "absolute", inset: 0, filter: "url(#" + grainId + ")", opacity: 0.05, pointerEvents: "none" }} />

            <div
                style={{
                    position: "absolute", top: mobile ? "auto" : navOffset + 90, bottom: mobile ? 96 : 0, left: mobile ? 0 : "40%", right: 0,
                    height: mobile ? "46%" : "auto", perspective: 1800,
                    display: "flex", alignItems: "center", justifyContent: "center",
                }}
            >
                <div
                    ref={planeRef}
                    style={{
                        position: "relative", width: mobile ? "96%" : "min(700px, 52vw)", aspectRatio: "16 / 11",
                        transformStyle: "preserve-3d", willChange: "transform", transform: "rotateX(" + baseX + "deg) rotateZ(" + baseZ + "deg)",
                    }}
                >
                    <div
                        style={{
                            position: "absolute", width: "220%", height: "220%", top: "-60%", left: "-60%",
                            backgroundImage: "repeating-radial-gradient(circle at 50% 50%, transparent 0, transparent 38px, " + accent + " 39px, transparent 40px)",
                            opacity: 0.28, pointerEvents: "none",
                        }}
                    />
                    {cards.map((c, i) => (
                        <a
                            key={i}
                            href={c.link || undefined}
                            ref={(el) => { cardsRef.current[i] = el }}
                            className="topo-card"
                            style={{
                                position: "absolute", left: c.left, top: c.top, width: cardW, aspectRatio: "3 / 4",
                                transform: "translateZ(" + depths[i] + "px)", transformStyle: "preserve-3d",
                                display: "block", textDecoration: "none", color: text,
                            }}
                        >
                            <div
                                style={{
                                    position: "absolute", inset: 0, borderRadius: 10, overflow: "hidden",
                                    backgroundColor: "rgba(0,0,0,0.2)", backgroundImage: c.src ? "url(" + c.src + ")" : undefined,
                                    backgroundSize: "cover", backgroundPosition: "center",
                                    border: "3px solid " + text, boxShadow: "0 30px 60px rgba(0,0,0,0.45)",
                                }}
                            />
                            {c.name ? (
                                <div
                                    style={{
                                        position: "absolute", left: 0, right: 0, top: "100%", marginTop: 10, textAlign: "center",
                                        fontFamily: "Marcellus, serif", fontSize: mobile ? 10 : 14, letterSpacing: "0.12em", textTransform: "uppercase",
                                        whiteSpace: "nowrap",
                                    }}
                                >
                                    {c.name}
                                </div>
                            ) : null}
                        </a>
                    ))}
                </div>
            </div>

            <div
                style={{
                    position: "absolute", inset: 0, padding: pad, paddingTop: pad + navOffset, display: "grid",
                    gridTemplateColumns: "1fr 1fr", gridTemplateRows: "auto 1fr auto", pointerEvents: "none", zIndex: 2,
                }}
            >
                <div style={{ fontFamily: "Marcellus, serif", letterSpacing: "0.14em", fontSize: mobile ? 11 : 14, textTransform: "uppercase" }}>{brand}</div>
                <div />
                <h1
                    style={{
                        gridColumn: mobile ? "1 / -1" : "1 / 2", alignSelf: mobile ? "start" : "center", margin: mobile ? "28px 0 0" : 0,
                        fontFamily: "'Cormorant Garamond', serif", fontWeight: 600, color: text,
                        fontSize: mobile ? "clamp(3rem, 15vw, 4.6rem)" : "clamp(4.5rem, 8.4vw, 9rem)", lineHeight: 0.92, letterSpacing: "-0.02em",
                        textShadow: "0 2px 0 rgba(0,0,0,0.15), 0 10px 40px rgba(0,0,0,0.45)",
                    }}
                >
                    {titleLine1}
                    <br />
                    {titleLine2}
                </h1>
                <div style={{ gridColumn: "1 / -1", display: "flex", flexDirection: mobile ? "column" : "row", gap: 16, justifyContent: "space-between", alignItems: mobile ? "flex-start" : "flex-end" }}>
                    <div style={{ fontFamily: mono, fontSize: mobile ? 10 : 12, letterSpacing: "0.06em", lineHeight: 1.7, textTransform: "uppercase", display: mobile ? "none" : "block" }}>
                        <div>{captionLine1}</div>
                        <div>{captionLine2}</div>
                    </div>
                    <a
                        href={ctaLink}
                        className="topo-cta"
                        style={{
                            pointerEvents: "auto", background: text, color: ctaText, padding: mobile ? "14px 24px" : "16px 32px",
                            textDecoration: "none", fontWeight: 600, fontSize: mobile ? 12 : 13, letterSpacing: "0.14em", textTransform: "uppercase",
                            clipPath: "polygon(0 0, 100% 0, 100% 70%, 88% 100%, 0 100%)", transition: "transform 0.3s, background 0.3s",
                        }}
                    >
                        {ctaLabel}
                    </a>
                </div>
            </div>

            <div style={{ position: "absolute", bottom: 24, left: "50%", width: 1, height: 56, overflow: "hidden", zIndex: 2, opacity: mobile ? 0 : 1 }}>
                <div className="topo-scroll" style={{ width: 1, height: "100%", background: text }} />
            </div>

            <style>{".topo-cta:hover{background:" + accent + "!important;transform:translateY(-5px)}" +
                ".topo-card>div:first-child{transition:box-shadow .3s}.topo-card:hover>div:first-child{box-shadow:0 40px 80px rgba(0,0,0,0.6)}" +
                "@keyframes topoScroll{0%{transform:translateY(-100%)}100%{transform:translateY(100%)}}" +
                ".topo-scroll{animation:topoScroll 2s cubic-bezier(0.77,0,0.175,1) infinite}" +
                "@media (prefers-reduced-motion: reduce){.topo-scroll{animation:none}}"}</style>
        </div>
    )
}

TopoHero.defaultProps = {
    brand: "Pays d’Ouche · Normandie",
    titleLine1: "Gîtes de charme",
    titleLine2: "en Normandie",
    captionLine1: "[ Neaufles-Auvergny · Eure ]",
    captionLine2: "Trois maisons, trois piscines couvertes",
    ctaLabel: "Découvrir les gîtes",
    ctaLink: "#gites",
    name1: "La Vallée",
    name2: "Le Grand Clos",
    name3: "La Marnière",
    background: "#634543",
    text: "#EBE6D7",
    accent: "#CAB88C",
    ctaText: "#634543",
    navOffset: 76,
}

addPropertyControls(TopoHero, {
    brand: { type: ControlType.String, title: "Marque" },
    titleLine1: { type: ControlType.String, title: "Titre 1" },
    titleLine2: { type: ControlType.String, title: "Titre 2" },
    captionLine1: { type: ControlType.String, title: "Légende 1" },
    captionLine2: { type: ControlType.String, title: "Légende 2" },
    ctaLabel: { type: ControlType.String, title: "Bouton" },
    ctaLink: { type: ControlType.Link, title: "Lien bouton" },
    image1: { type: ControlType.ResponsiveImage, title: "Photo 1" },
    name1: { type: ControlType.String, title: "Nom 1" },
    link1: { type: ControlType.Link, title: "Lien 1" },
    image2: { type: ControlType.ResponsiveImage, title: "Photo 2" },
    name2: { type: ControlType.String, title: "Nom 2" },
    link2: { type: ControlType.Link, title: "Lien 2" },
    image3: { type: ControlType.ResponsiveImage, title: "Photo 3" },
    name3: { type: ControlType.String, title: "Nom 3" },
    link3: { type: ControlType.Link, title: "Lien 3" },
    background: { type: ControlType.Color, title: "Fond" },
    text: { type: ControlType.Color, title: "Texte" },
    accent: { type: ControlType.Color, title: "Accent" },
    ctaText: { type: ControlType.Color, title: "Texte bouton" },
    navOffset: { type: ControlType.Number, title: "Marge menu", min: 0, max: 200 },
})
