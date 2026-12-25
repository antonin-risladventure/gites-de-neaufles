import * as React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { motion, MotionValue, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion"

/**
 * Hero « L'arrivée » : un petit film que l'on fait défiler, inspiré de « Arrival Palace Scroll »
 * (systra-tools, 21st.dev). On part de la campagne, une porte en arche s'ouvre sur la maison,
 * puis sur le salon, puis sur la piscine. Chaque arche grandit jusqu'à remplir l'écran pendant
 * que l'image précédente s'enfonce, comme si la caméra passait la porte.
 */

export type Scene = { image: string; position?: string; label: string; kicker: string; title: string; text: string }
type Props = {
    scenes: Scene[]
    caption?: string
    ctaLabel?: string
    ctaLink?: string
    gites?: { name: string; link: string }[]
}

// Fenêtres de défilement (0 à 1) de chaque passage de porte : scène k vers scène k + 1.
const T: [number, number][] = [[0.1, 0.34], [0.42, 0.66], [0.74, 0.96]]
const ease = (v: number) => (v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2)

type Geo = { W: number; H: number; cx0: number; by0: number; aw0: number }

function arch(v: number, G: Geo) {
    const s = Math.pow(v, 2)
    const m = ease(v)
    const big = Math.max(G.W, G.H) * 2.6
    const aw = G.aw0 + (big - G.aw0) * s
    const ah = aw * 1.42
    const cx = G.cx0 + (G.W / 2 - G.cx0) * m
    const by = G.by0 + (G.H * 1.08 - G.by0) * m
    return { left: cx - aw / 2, top: by - ah, w: aw, h: ah }
}

function sized(src: string, w: number) {
    return src.replace(/(-\d+)?\.webp$/, "-" + w + ".webp")
}

function Photo({ scene, eager }: { scene: Scene; eager?: boolean }) {
    return (
        <img
            src={sized(scene.image, 1024)}
            srcSet={sized(scene.image, 1024) + " 1024w, " + sized(scene.image, 2048) + " 2048w"}
            sizes="100vw"
            alt=""
            draggable={false}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            {...({ fetchpriority: eager ? "high" : "auto" } as any)}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: scene.position || "50% 50%", userSelect: "none" }}
        />
    )
}

/** Une porte en arche qui s'ouvre sur la scène suivante. */
function Door({ p, k, scene, geo, tick, nextOut, label, reduce }: { p: MotionValue<number>; k: number; scene: Scene; geo: React.MutableRefObject<Geo>; tick: MotionValue<number>; nextOut: MotionValue<number> | null; label: string; reduce: boolean }) {
    const [a, b] = T[k]
    const e = useTransform(p, [a, b], [0, 1], { clamp: true })
    const appear = useTransform(p, k === 0 ? [-1, 0] : [a - 0.07, a - 0.015], [0, 1], { clamp: true })
    const g = useTransform([e, tick] as any, ([v]: any) => arch(v, geo.current))
    const left = useTransform(g, (o: any) => o.left)
    const top = useTransform(g, (o: any) => o.top)
    const width = useTransform(g, (o: any) => o.w)
    const height = useTransform(g, (o: any) => o.h)
    const radius = useTransform(g, (o: any) => o.w / 2 + "px " + o.w / 2 + "px 0 0")
    const innerX = useTransform(g, (o: any) => -o.left)
    const innerY = useTransform(g, (o: any) => -o.top)
    const innerW = useTransform(tick, () => geo.current.W)
    const innerH = useTransform(tick, () => geo.current.H)
    const zero = useMotionValue(0)
    const out = nextOut || zero
    const innerScale = useTransform([e, out] as any, ([v, o]: any) => (1.22 - 0.22 * ease(v)) * (1 + 0.5 * ease(o)))
    const dark = useTransform(out, [0, 1], [0, 0.6])
    const frame = useTransform(e, [0, 0.75, 1], [1, 0.6, 0])
    const labelOp = useTransform([appear, e] as any, ([ap, v]: any) => ap * Math.max(0, 1 - v * 6))
    const sceneScale = useTransform(appear, [0, 1], [0.6, 1])

    return (
        <>
            <motion.div
                aria-hidden="true"
                style={{ position: "absolute", left, top, width, height, borderRadius: radius, overflow: "hidden", opacity: appear, scale: sceneScale, transformOrigin: "50% 100%", zIndex: 2 + k, background: "#2a1d1b", willChange: reduce ? undefined : "transform" }}
            >
                <motion.div style={{ position: "absolute", left: 0, top: 0, x: innerX, y: innerY, width: innerW, height: innerH }}>
                    <motion.div style={{ position: "absolute", inset: 0, scale: innerScale }}>
                        <Photo scene={scene} />
                        <motion.div style={{ position: "absolute", inset: 0, background: "#1c1210", opacity: dark }} />
                    </motion.div>
                </motion.div>
                <motion.div style={{ position: "absolute", inset: 0, borderRadius: "inherit", boxShadow: "inset 0 0 0 1px rgba(235,230,215,0.75), inset 0 0 40px rgba(20,12,10,0.35)", opacity: frame, pointerEvents: "none" }} />
            </motion.div>
            {/* Petit écriteau sous la porte : la pièce dans laquelle on va entrer. */}
            <motion.div
                aria-hidden="true"
                className="ha-doorlabel"
                style={{ position: "absolute", left: useTransform(tick, () => geo.current.cx0), top: useTransform(tick, () => geo.current.by0 + 14), x: "-50%", opacity: labelOp, zIndex: 9 }}
            >
                <span className="ha-dot" />{label}
            </motion.div>
        </>
    )
}

/** Texte d'une scène : il arrive quand la porte finit de s'ouvrir et repart quand la suivante s'ouvre. */
function SceneText({ p, i, n, children }: { p: MotionValue<number>; i: number; n: number; children: React.ReactNode }) {
    const inR = i === 0 ? [-2, -1] : [T[i - 1][1] - 0.1, T[i - 1][1] - 0.01]
    const outR = i === n - 1 ? [2, 3] : [T[i][0] + 0.005, T[i][0] + 0.07]
    const op = useTransform(p, [inR[0], inR[1], outR[0], outR[1]], [0, 1, 1, 0])
    const y = useTransform(p, [inR[0], inR[1], outR[0], outR[1]], [40, 0, 0, -40])
    const blur = useTransform(p, [inR[0], inR[1], outR[0], outR[1]], [10, 0, 0, 10])
    const filter = useTransform(blur, (b) => (b > 0.2 ? "blur(" + b.toFixed(1) + "px)" : "none"))
    const pe = useTransform(op, (o) => (o > 0.5 ? "auto" : "none"))
    return <motion.div className="ha-text" style={{ opacity: op, y, filter, pointerEvents: pe as any }}>{children}</motion.div>
}

function Rail({ p, scenes }: { p: MotionValue<number>; scenes: Scene[] }) {
    const fill = useTransform(p, [0, 1], ["0%", "100%"])
    const [active, setActive] = useState(0)
    useEffect(() => p.on("change", (v) => {
        let a = 0
        T.forEach(([s, e], k) => { if (v >= (s + e) / 2) a = k + 1 })
        setActive((o) => (o === a ? o : a))
    }), [p])
    return (
        <div className="ha-rail" aria-hidden="true">
            <div className="ha-rail-line"><motion.span style={{ height: fill }} /></div>
            {scenes.map((s, i) => (
                <div key={i} className={"ha-rail-item" + (i === active ? " on" : "") + (i < active ? " done" : "")}>
                    <span className="ha-rail-num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="ha-rail-label">{s.label}</span>
                </div>
            ))}
        </div>
    )
}

export default function HeroArrivee({ scenes, caption, ctaLabel = "Découvrir les gîtes", ctaLink = "#gites", gites = [] }: Props) {
    const rootRef = useRef<HTMLElement>(null)
    const stageRef = useRef<HTMLDivElement>(null)
    const geo = useRef<Geo>({ W: 1440, H: 820, cx0: 1000, by0: 690, aw0: 190 })
    const tick = useMotionValue(0)
    const [mobile, setMobile] = useState(false)
    const [ready, setReady] = useState(false)
    const reduce = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches

    useLayoutEffect(() => {
        const el = stageRef.current
        if (!el) return
        const measure = () => {
            const r = el.getBoundingClientRect()
            const W = r.width, H = r.height
            const m = W < 810
            geo.current = m
                ? { W, H, cx0: W * 0.5, by0: H * 0.86, aw0: Math.min(150, W * 0.36) }
                : { W, H, cx0: W * (W < 1200 ? 0.72 : 0.7), by0: H * 0.8, aw0: Math.max(150, Math.min(220, W * 0.13)) }
            setMobile(m)
            tick.set(tick.get() + 1)
        }
        measure()
        const ro = new ResizeObserver(measure)
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    // Attend la fin de l'intro au pinceau avant l'entrée en scène.
    useEffect(() => {
        const go = () => requestAnimationFrame(() => setReady(true))
        if ((window as any).__gdnIntroActive) {
            window.addEventListener("gdn:intro-done", go, { once: true })
            const safety = setTimeout(go, 6500)
            return () => { window.removeEventListener("gdn:intro-done", go); clearTimeout(safety) }
        }
        const t = setTimeout(go, 60)
        return () => clearTimeout(t)
    }, [])

    const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start start", "end end"] })
    const p = useSpring(scrollYProgress, { stiffness: 140, damping: 32, mass: 0.35, restDelta: 0.0005 })

    // Chaque scène s'enfonce quand la porte suivante s'ouvre.
    const out1 = useTransform(p, T[1], [0, 1], { clamp: true })
    const out2 = useTransform(p, T[2], [0, 1], { clamp: true })
    const baseOut = useTransform(p, T[0], [0, 1], { clamp: true })
    const baseScale = useTransform(baseOut, (o) => 1 + 0.5 * ease(o))
    const baseDark = useTransform(baseOut, [0, 1], [0, 0.6])
    const hintOp = useTransform(p, [0, 0.05], [1, 0])

    const n = scenes.length
    const go = (e: React.MouseEvent, href: string) => {
        if (href.charAt(0) !== "#") return
        const t = document.getElementById(href.slice(1))
        if (!t) return
        e.preventDefault()
        const bar = (document.querySelector("nav") as HTMLElement | null)?.getBoundingClientRect().height || 76
        window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - bar, behavior: "smooth" })
    }

    const texts = scenes.map((s, i) => (
        <SceneText key={i} p={p} i={i} n={n}>
            <p className="ha-kicker"><span className="ha-num">{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>{s.kicker}</p>
            {i === 0 ? (
                <h1 className="ha-title ha-h1" aria-label={s.title.replace("\n", " ")}>
                    {s.title.split("\n").map((line, l) => (
                        <span key={l} className="ha-line"><span style={{ transitionDelay: 0.15 + l * 0.12 + "s" }}>{line}</span></span>
                    ))}
                </h1>
            ) : (
                <h2 className="ha-title">{s.title}</h2>
            )}
            <p className="ha-body">{s.text}</p>
            {i === n - 1 ? (
                <div className="ha-cta">
                    <a className="ha-btn" href={ctaLink} onClick={(e) => go(e, ctaLink)}>{ctaLabel}<span aria-hidden="true">→</span></a>
                    <div className="ha-chips">
                        {gites.map((g) => <a key={g.link} href={g.link} className="ha-chip">{g.name}</a>)}
                    </div>
                </div>
            ) : null}
        </SceneText>
    ))

    if (reduce) {
        return (
            <section id="accueil" className="ha ha-static ha-ready" ref={rootRef as any}>
                <style>{CSS}</style>
                <div className="ha-stage" ref={stageRef}>
                    <div className="ha-layer"><Photo scene={scenes[0]} eager /></div>
                    <div className="ha-shade" />
                    <div className="ha-copy">
                        <p className="ha-kicker">{scenes[0].kicker}</p>
                        <h1 className="ha-title ha-h1">{scenes[0].title.replace("\n", " ")}</h1>
                        <p className="ha-body">{scenes[0].text}</p>
                        <div className="ha-cta"><a className="ha-btn" href={ctaLink} onClick={(e) => go(e, ctaLink)}>{ctaLabel}<span aria-hidden="true">→</span></a></div>
                    </div>
                </div>
            </section>
        )
    }

    return (
        <section id="accueil" ref={rootRef as any} className={"ha" + (ready ? " ha-ready" : "") + (mobile ? " ha-mobile" : "")} aria-label="Bienvenue aux Gîtes de Neaufles">
            <style>{CSS}</style>
            <div className="ha-sticky">
                <div className="ha-stage" ref={stageRef}>
                    <motion.div className="ha-layer ha-base" style={{ scale: baseScale, transformOrigin: mobile ? "50% 86%" : "70% 80%" }}>
                        <div className="ha-kenburns"><Photo scene={scenes[0]} eager /></div>
                        <motion.div style={{ position: "absolute", inset: 0, background: "#1c1210", opacity: baseDark }} />
                    </motion.div>
                    {scenes.slice(1).map((s, k) => (
                        <Door key={k} p={p} k={k} scene={s} geo={geo} tick={tick} nextOut={k === 0 ? out1 : k === 1 ? out2 : null} label={s.label} reduce={reduce} />
                    ))}
                    <div className="ha-shade" aria-hidden="true" />
                    <div className="ha-grain" aria-hidden="true" />
                    <div className="ha-top">
                        <span className="ha-caption">{caption}</span>
                    </div>
                    <div className="ha-copy">{texts}</div>
                    {!mobile ? <Rail p={p} scenes={scenes} /> : null}
                    <motion.div className="ha-hint" style={{ opacity: hintOp }} aria-hidden="true">
                        <span className="ha-mouse"><span /></span>
                        Faites défiler pour entrer
                    </motion.div>
                </div>
            </div>
        </section>
    )
}

const CSS = `
.ha{position:relative;height:calc((100svh - var(--bar)) * 4.4);background:#1c1210;color:#EBE6D7}
.ha-sticky{position:sticky;top:var(--bar);height:calc(100svh - var(--bar));overflow:hidden}
.ha-stage{position:relative;width:100%;height:100%;overflow:hidden;isolation:isolate}
.ha-static{height:calc(100svh - var(--bar))}
.ha-static .ha-stage{height:calc(100svh - var(--bar))}
.ha-layer{position:absolute;inset:0;overflow:hidden}
.ha-kenburns{position:absolute;inset:0;transform:scale(1.14);transition:transform 2.6s cubic-bezier(.22,1,.36,1)}
.ha-ready .ha-kenburns{transform:scale(1)}
.ha-shade{position:absolute;inset:0;z-index:7;pointer-events:none;background:
 linear-gradient(90deg,rgba(28,18,16,.72) 0%,rgba(28,18,16,.35) 38%,rgba(28,18,16,0) 62%),
 linear-gradient(0deg,rgba(28,18,16,.55) 0%,rgba(28,18,16,0) 40%),
 linear-gradient(180deg,rgba(28,18,16,.45) 0%,rgba(28,18,16,0) 22%)}
.ha-mobile .ha-shade{background:linear-gradient(180deg,rgba(28,18,16,.78) 0%,rgba(28,18,16,.45) 42%,rgba(28,18,16,0) 62%),linear-gradient(0deg,rgba(28,18,16,.4) 0%,rgba(28,18,16,0) 30%)}
.ha-grain{position:absolute;inset:-50%;z-index:8;pointer-events:none;opacity:.07;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");animation:haGrain 1.2s steps(4) infinite}
@keyframes haGrain{0%{transform:translate(0,0)}25%{transform:translate(-3%,2%)}50%{transform:translate(2%,-3%)}75%{transform:translate(-2%,-1%)}100%{transform:translate(0,0)}}
.ha-mobile .ha-grain{display:none}
.ha-top{position:absolute;z-index:10;left:40px;right:40px;top:28px;display:flex;justify-content:space-between;align-items:center;opacity:0;transform:translateY(-8px);transition:opacity 1s ease .9s,transform 1s cubic-bezier(.22,1,.36,1) .9s}
.ha-ready .ha-top{opacity:1;transform:none}
.ha-caption{font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:12px;letter-spacing:.08em;color:rgba(235,230,215,.85)}
.ha-copy{position:absolute;z-index:10;left:40px;bottom:56px;width:min(640px,52%);display:grid}
.ha-copy>.ha-text{grid-area:1/1;align-self:end}
.ha-kicker{display:flex;align-items:center;gap:14px;font-family:Montserrat,sans-serif;font-size:12px;font-weight:500;letter-spacing:.28em;text-transform:uppercase;color:#DBCFB2;margin:0 0 18px}
.ha-num{font-family:'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.06em;color:rgba(235,230,215,.6);font-size:11px}
.ha-title{font-family:'Cormorant Garamond',serif;font-weight:500;font-size:clamp(46px,6.4vw,104px);line-height:.98;letter-spacing:-.015em;color:#EBE6D7;margin:0;text-wrap:balance;text-shadow:0 2px 30px rgba(20,12,10,.25)}
.ha-h1{font-size:clamp(52px,7.6vw,124px)}
.ha-line{display:block;overflow:hidden;padding-bottom:.06em}
.ha-line>span{display:block;transform:translateY(105%);transition:transform 1.3s cubic-bezier(.22,1,.36,1)}
.ha-ready .ha-line>span{transform:none}
.ha-body{font-family:Montserrat,sans-serif;font-size:17px;line-height:1.65;color:rgba(235,230,215,.88);margin:20px 0 0;max-width:480px}
.ha-text:first-child .ha-kicker,.ha-text:first-child .ha-body{opacity:0;transform:translateY(14px);transition:opacity 1s ease .7s,transform 1s cubic-bezier(.22,1,.36,1) .7s}
.ha-ready .ha-text:first-child .ha-kicker,.ha-ready .ha-text:first-child .ha-body{opacity:1;transform:none}
.ha-cta{display:flex;flex-wrap:wrap;align-items:center;gap:18px;margin-top:30px}
.ha-btn{display:inline-flex;align-items:center;gap:12px;padding:17px 28px;border-radius:999px;background:#EBE6D7;color:#634543;text-decoration:none;font-family:Montserrat,sans-serif;font-size:12px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;transition:transform .35s cubic-bezier(.22,1,.36,1),background .35s}
.ha-btn span{transition:transform .35s cubic-bezier(.22,1,.36,1)}
.ha-chips{display:flex;flex-wrap:wrap;gap:8px}
.ha-chip{padding:10px 16px;border-radius:999px;border:1px solid rgba(235,230,215,.45);color:#EBE6D7;text-decoration:none;font-family:Montserrat,sans-serif;font-size:12px;font-weight:500;letter-spacing:.06em;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);background:rgba(235,230,215,.08);transition:background .3s,border-color .3s}
@media (hover:hover){.ha-btn:hover{transform:translateY(-2px);background:#fff}.ha-btn:hover span{transform:translateX(4px)}.ha-chip:hover{background:rgba(235,230,215,.2);border-color:rgba(235,230,215,.8)}}
.ha-doorlabel{display:inline-flex;align-items:center;gap:8px;white-space:nowrap;font-family:Montserrat,sans-serif;font-size:11px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:#EBE6D7;text-shadow:0 1px 12px rgba(20,12,10,.5);pointer-events:none}
.ha-dot{width:7px;height:7px;border-radius:9px;background:#EBE6D7;animation:haDot 1.8s ease-out infinite}
@keyframes haDot{0%{box-shadow:0 0 0 0 rgba(235,230,215,.7)}70%{box-shadow:0 0 0 10px rgba(235,230,215,0)}100%{box-shadow:0 0 0 0 rgba(235,230,215,0)}}
.ha-rail{position:absolute;z-index:10;right:40px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:26px;padding-left:22px;opacity:0;transition:opacity 1s ease 1.1s}
.ha-ready .ha-rail{opacity:1}
.ha-rail-line{position:absolute;left:0;top:6px;bottom:6px;width:1px;background:rgba(235,230,215,.25)}
.ha-rail-line span{position:absolute;left:0;top:0;width:1px;background:#EBE6D7}
.ha-rail-item{display:flex;align-items:baseline;gap:10px;font-family:Montserrat,sans-serif;color:rgba(235,230,215,.45);transition:color .5s}
.ha-rail-item.on,.ha-rail-item.done{color:#EBE6D7}
.ha-rail-num{font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:10px}
.ha-rail-label{font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;max-width:0;overflow:hidden;white-space:nowrap;transition:max-width .6s cubic-bezier(.22,1,.36,1)}
.ha-rail-item.on .ha-rail-label{max-width:140px}
.ha-hint{position:absolute;z-index:10;left:50%;bottom:22px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;font-family:Montserrat,sans-serif;font-size:10.5px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:rgba(235,230,215,.8);white-space:nowrap}
.ha-hint{visibility:hidden}.ha-ready .ha-hint{visibility:visible;animation:haIn 1s ease 1.4s both}
@keyframes haIn{from{opacity:0}}
.ha-mouse{width:18px;height:28px;border:1.5px solid rgba(235,230,215,.7);border-radius:10px;position:relative}
.ha-mouse span{position:absolute;left:50%;top:5px;width:2px;height:6px;margin-left:-1px;border-radius:2px;background:#EBE6D7;animation:haWheel 1.6s ease-in-out infinite}
@keyframes haWheel{0%{transform:translateY(0);opacity:1}70%{transform:translateY(8px);opacity:0}100%{opacity:0}}
@media (max-width:1199px){.ha-copy{left:32px;bottom:48px;width:min(560px,58%)}.ha-top{left:32px;right:32px}.ha-rail{right:28px}}
.ha-mobile .ha-copy{left:20px;right:20px;top:64px;bottom:auto;width:auto}
.ha-mobile .ha-copy>.ha-text{align-self:start}
.ha-mobile .ha-top{left:20px;right:20px;top:22px}
.ha-mobile .ha-title{font-size:clamp(40px,11vw,60px)}
.ha-mobile .ha-h1{font-size:clamp(46px,13vw,68px)}
.ha-mobile .ha-body{font-size:15px;margin-top:14px}
.ha-mobile .ha-kicker{margin-bottom:12px;font-size:11px}
.ha-mobile .ha-cta{margin-top:20px;gap:12px}
.ha-mobile .ha-btn{width:100%;justify-content:center}
.ha-mobile .ha-hint{display:none}
.ha-mobile .ha-doorlabel{font-size:10px}
`
