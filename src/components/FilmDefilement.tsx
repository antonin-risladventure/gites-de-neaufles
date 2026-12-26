import * as React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { motion, useMotionValueEvent, useScroll, useTransform, MotionValue } from "framer-motion"
import { withBase } from "../data/site"

/**
 * « Film au défilement » : une vraie vidéo découpée en images (scripts/film.sh) qui avance
 * quand on fait défiler la page, comme si on marchait dans le gîte.
 *
 * Les images sont dans public/film/<nom>/ (l = grand écran, s = téléphone) avec film.json.
 * Tant qu'il n'y a pas de film, le passage n'affiche rien.
 *
 * Fluidité : un seul <canvas>, on ne redessine que quand l'image change ; les légendes
 * ne bougent qu'en opacité et en position.
 */

type Legende = { de: number; a: number; kicker?: string; titre: string }
type Film = { count: number; width: number; height: number }

function Accent({ text }: { text: string }) {
    const parts = text.split("*")
    return <>{parts.map((p, i) => (i % 2 ? <span key={i} className="accent">{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}</>
}

function LegendeFilm({ p, l }: { p: MotionValue<number>; l: Legende }) {
    const f = 0.06
    const opacity = useTransform(p, [l.de - f, l.de, l.a - f, l.a], [0, 1, 1, 0])
    const y = useTransform(p, [l.de - f, l.de, l.a - f, l.a], [28, 0, 0, -20])
    return (
        <motion.div className="fd-legende" style={{ opacity, y }}>
            {l.kicker ? <span className="fd-kicker">{l.kicker}</span> : null}
            <span className="fd-titre"><Accent text={l.titre} /></span>
        </motion.div>
    )
}

export default function FilmDefilement({ nom, legendes = [], longueur = 340 }: { nom: string; legendes?: Legende[]; longueur?: number }) {
    const [film, setFilm] = useState<Film | null>(null)
    // Le film existe-t-il ? Sinon le passage n'affiche rien.
    useEffect(() => {
        let ok = true
        fetch(withBase("/film/" + nom + "/film.json"))
            .then((r) => (r.ok ? r.json() : null))
            .then((j) => { if (ok && j && j.count > 1) setFilm(j) })
            .catch(() => {})
        return () => { ok = false }
    }, [nom])
    if (!film) return null
    // La scène n'est montée qu'une fois le film connu : le suivi du défilement s'accroche alors bien au passage.
    return <FilmScene nom={nom} film={film} legendes={legendes} longueur={longueur} />
}

function FilmScene({ nom, film, legendes, longueur }: { nom: string; film: Film; legendes: Legende[]; longueur: number }) {
    const secRef = useRef<HTMLElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [petit, setPetit] = useState(false)
    const [near, setNear] = useState(false)
    const frames = useRef<(HTMLImageElement | null)[]>([])
    const current = useRef(-1)
    const wanted = useRef(0)

    useLayoutEffect(() => { setPetit(window.innerWidth < 810) }, [])

    // On commence à charger les images quand le passage est à moins de 1400 px de l'écran.
    useEffect(() => {
        const el = secRef.current
        if (!film || !el || near) return
        const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { setNear(true); io.disconnect() } }, { rootMargin: "1400px 0px" })
        io.observe(el)
        return () => io.disconnect()
    }, [film, near])

    const { scrollYProgress } = useScroll({ target: secRef, offset: ["start start", "end end"] })
    // Le film suit directement le défilement (aucun amorti : pas de retard sous le doigt).
    const p = scrollYProgress
    const bar = useTransform(p, [0, 1], ["0%", "100%"])

    const draw = (i: number) => {
        const c = canvasRef.current
        if (!c || !film) return
        // Image demandée pas encore chargée : on montre la plus proche déjà prête.
        let k = i
        while (k > 0 && !(frames.current[k] && frames.current[k]!.complete)) k--
        const img = frames.current[k]
        if (!img || !img.complete || k === current.current) return
        current.current = k
        const ctx = c.getContext("2d")
        if (!ctx) return
        const cw = c.width, ch = c.height
        const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight)
        const w = img.naturalWidth * s, h = img.naturalHeight * s
        ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h)
    }

    // Taille du canvas = taille affichée (écran Retina compris, plafonné pour rester léger).
    useEffect(() => {
        const c = canvasRef.current
        if (!c || !film) return
        const fit = () => {
            const r = c.getBoundingClientRect()
            const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
            c.width = Math.round(r.width * dpr)
            c.height = Math.round(r.height * dpr)
            current.current = -1
            draw(wanted.current)
        }
        fit()
        const ro = new ResizeObserver(fit)
        ro.observe(c)
        return () => ro.disconnect()
    }, [film])

    // Chargement des images quand le passage approche : la première tout de suite, puis toutes dans l'ordre.
    useEffect(() => {
        if (!film || !near || frames.current.length) return
        const dir = withBase("/film/" + nom + "/" + (petit ? "s" : "l") + "/")
        const n = film.count
        frames.current = new Array(n).fill(null)
        let next = 0, alive = true
        const load = (i: number) => new Promise<void>((res) => {
            const im = new Image()
            im.decoding = "async"
            im.onload = () => { if (alive) { frames.current[i] = im; if (i <= wanted.current) { current.current = -1; draw(wanted.current) } } res() }
            im.onerror = () => res()
            im.src = dir + String(i + 1).padStart(3, "0") + ".webp"
        })
        const worker = async () => { while (alive && next < n) await load(next++) }
        load(0).then(() => { next = Math.max(next, 1); for (let k = 0; k < 4; k++) worker() })
        return () => { alive = false }
    }, [film, near, petit])

    useMotionValueEvent(p, "change", (v) => {
        if (!film) return
        const i = Math.min(film.count - 1, Math.max(0, Math.round(v * (film.count - 1))))
        wanted.current = i
        if (i !== current.current) requestAnimationFrame(() => draw(wanted.current))
    })

    return (
        <section ref={secRef} className="fd" style={{ height: longueur + "svh" }} aria-label="L'arrivée au domaine, en film">
            <div className="fd-scene">
                <canvas ref={canvasRef} className="fd-canvas" aria-hidden="true" />
                <div className="fd-voile" aria-hidden="true" />
                {legendes.map((l, i) => <LegendeFilm key={i} p={p} l={l} />)}
                <div className="fd-barre" aria-hidden="true"><motion.span style={{ width: bar }} /></div>
            </div>
        </section>
    )
}
