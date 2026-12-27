import * as React from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

function srcOf(img: any): string {
    if (!img) return ""
    if (typeof img === "string") return img
    return img.src || ""
}
function wrap(v: number, n: number): number {
    return n > 0 ? ((v % n) + n) % n : 0
}
function offsetOf(i: number, pos: number, n: number): number {
    return n <= 0 ? 0 : wrap(i - pos + n / 2, n) - n / 2
}
function toRgb(c: string): number[] {
    const s = (c || "").trim()
    if (s.charAt(0) === "#") {
        let h = s.slice(1)
        if (h.length === 3) h = h.split("").map((x) => x + x).join("")
        const n = parseInt(h.slice(0, 6), 16)
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
    }
    const m = s.match(/rgba?\(([^)]+)\)/)
    if (m) {
        const p = m[1].split(",").map((x) => parseFloat(x))
        return [p[0] / 255, p[1] / 255, p[2] / 255]
    }
    return [0.39, 0.27, 0.26]
}
function pad2(n: number): string {
    return n < 10 ? "0" + n : String(n)
}
function buildGrid(cols: number, rows: number): Float32Array {
    const out: number[] = []
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const x0 = c / cols, x1 = (c + 1) / cols, y0 = r / rows, y1 = (r + 1) / rows
            out.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1)
        }
    }
    return new Float32Array(out)
}

const VERT =
    "attribute vec2 aPos;uniform vec2 uRes;uniform vec2 uSize;uniform float uX;uniform float uBend;uniform float uVel;uniform float uIntro;uniform float uLift;varying vec2 vUv;varying float vX;" +
    "void main(){vec2 p=vec2(uX+(aPos.x-0.5)*uSize.x,(aPos.y-0.5)*uSize.y);p.y-=(1.0-uIntro)*uSize.y*0.9;vec2 n=p/(uRes*0.5);float x=clamp(n.x,-1.4,1.4);" +
    "n.y*=1.0+uBend*x*x;n.y+=uVel*0.05*sin(aPos.x*3.14159)*(aPos.y-0.5);n.x*=1.0-0.06*uBend*x*x;n.y+=uLift;vUv=aPos;vX=x;gl_Position=vec4(n,0.0,1.0);}"

const FRAG =
    "precision highp float;uniform sampler2D uTex;uniform vec2 uSize;uniform float uAspect;uniform float uVel;uniform float uIntro;uniform float uShift;uniform float uReady;uniform vec3 uBg;varying vec2 vUv;varying float vX;" +
    "float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.0))+min(max(d.x,d.y),0.0)-r;}" +
    "void main(){float a=uSize.x/uSize.y;vec2 uv=vUv-0.5;if(uAspect>a)uv.x*=a/uAspect;else uv.y*=uAspect/a;uv=uv/1.06+0.5;uv.x+=uShift;" +
    "float ca=(0.0008+0.003*vX*vX)*(1.0+abs(uVel)*1.2);" +
    "vec3 c=vec3(texture2D(uTex,uv+vec2(ca,0.0)).r,texture2D(uTex,uv).g,texture2D(uTex,uv-vec2(ca,0.0)).b);" +
    "c=mix(uBg*0.8,c,uReady);c=mix(c,uBg*0.5,0.55*min(1.0,vX*vX));" +
    "float d=box((vUv-0.5)*uSize,uSize*0.5,14.0);c+=smoothstep(-4.0,0.0,d)*0.08;c+=0.05*smoothstep(0.55,1.0,vUv.y)*(1.0-abs(vX));" +
    "float al=smoothstep(0.75,-0.75,d)*uIntro;gl_FragColor=vec4(c*al,al);}"

/**
 * Carrousel photo courbe en WebGL : les photos des gîtes défilent sur une surface
 * incurvée, au glisser, aux flèches ou au clavier, avec un filtre par gîte.
 *
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight any-prefer-fixed
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 760
 */
export default function CarrouselGites(props) {
    const { items, gites, only, label, hint, allLabel, linkLabel, bend, background, ink, accent } = props
    const fixed = typeof only === "string" ? only.trim() : ""
    const all = (items || []) as any[]
    const infos = (gites || []) as any[]
    const [filter, setFilter] = useState("")
    const [cur, setCur] = useState(0)
    const [noGl, setNoGl] = useState(false)
    const [w, setW] = useState(1200)
    const [live, setLive] = useState(false)
    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const ctl = useRef<any>({ go: (d: number) => {}, reset: () => {} })

    const list: number[] = []
    const active = fixed || filter
    all.forEach((it, i) => { if (!active || it.gite === active) list.push(i) })
    if (list.length === 0) all.forEach((_, i) => list.push(i))
    const listRef = useRef<number[]>(list)
    listRef.current = list
    const bgRef = useRef<number[]>(toRgb(background))
    bgRef.current = toRgb(background)

    useLayoutEffect(() => {
        const el = rootRef.current
        if (!el) return
        setW(el.getBoundingClientRect().width)
        if (RenderTarget.current() === RenderTarget.preview) setLive(true)
        const ro = new ResizeObserver((e) => { const nw = Math.round((e[0].target as HTMLElement).getBoundingClientRect().width); setW((o) => (Math.abs(o - nw) > 1 ? nw : o)) })
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    const srcKey = all.map((it) => srcOf(it.image)).join("|")

    useEffect(() => {
        const canvas = canvasRef.current
        const root = rootRef.current
        if (!canvas || !root || all.length === 0) return
        const isPreview = RenderTarget.current() === RenderTarget.preview
        const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: true, alpha: true, preserveDrawingBuffer: !isPreview }) as WebGLRenderingContext | null
        if (!gl) { setNoGl(true); return }
        const reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)

        const shader = (type: number, s: string) => { const sh = gl.createShader(type) as WebGLShader; gl.shaderSource(sh, s); gl.compileShader(sh); return sh }
        const prog = gl.createProgram() as WebGLProgram
        gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
        gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
        gl.linkProgram(prog)
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { setNoGl(true); return }
        gl.useProgram(prog)
        const grid = buildGrid(36, 12)
        const buf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW)
        const aPos = gl.getAttribLocation(prog, "aPos")
        gl.enableVertexAttribArray(aPos)
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
        const U: any = {}
        ;["uRes", "uSize", "uX", "uBend", "uVel", "uIntro", "uTex", "uAspect", "uShift", "uReady", "uLift", "uBg"].forEach((k) => { U[k] = gl.getUniformLocation(prog, k) })
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)

        let disposed = false
        let W = 1, H = 1, cw = 1, ch = 1, gap = 1
        let pos = 0, vel = 0, target = 0
        let intro = isPreview && !reduce ? 0 : 1
        let introStart = -1
        let dragging = false, startX = 0, startPos = 0, lastX = 0, lastT = 0, fling = 0
        let raf = 0, lastFrame = 0, visible = !isPreview, shown = -1

        const uploads: (() => void)[] = []
        let pumping = 0
        const pump = () => {
            if (pumping || disposed) return
            pumping = requestAnimationFrame(() => {
                pumping = 0
                const job = uploads.shift()
                if (job) job()
                if (uploads.length) pump()
            })
        }
        const tex = all.map((it) => {
            const t = gl.createTexture()
            gl.bindTexture(gl.TEXTURE_2D, t)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([80, 58, 56, 255]))
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
            const rec: any = { t: t, aspect: 1.3, ready: false, asked: false, load: null }
            const s = srcOf(it.image)
            rec.load = () => {
                if (rec.asked || !s) return
                rec.asked = true
                const img = new Image()
                img.crossOrigin = "anonymous"
                img.decoding = "async"
                img.onload = () => {
                    if (disposed) return
                    // Photo décodée en arrière-plan, puis envoyée à la carte graphique une seule par image affichée :
                    // plus de gel quand toutes les photos arrivent en même temps.
                    const up = () => uploads.push(() => {
                        if (disposed) return
                        gl.bindTexture(gl.TEXTURE_2D, t)
                        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
                        rec.aspect = img.naturalWidth / img.naturalHeight
                        rec.ready = true
                        kick()
                    })
                    const p = (img as any).decode ? img.decode() : Promise.resolve()
                    p.then(up, up).then(pump)
                }
                img.src = s.charAt(0) === "/" && s.indexOf("/images/") !== -1 ? s.replace(/\.webp$/, (W < 640 ? "-512" : "-1024") + ".webp") : s.indexOf("framerusercontent.com/images/") >= 0 ? s.split("?")[0] + "?scale-down-to=" + (W < 640 ? 512 : 1024) : s
            }
            return rec
        })

        const loadList = () => {
            if (!visible) return
            const L = listRef.current
            const n = L.length
            const c0 = wrap(Math.round(pos), n)
            for (let d = 0; d < n; d++) {
                const k = wrap(c0 + (d % 2 ? (d + 1) / 2 : -d / 2), n)
                const rec = tex[L[k]]
                if (rec) rec.load()
            }
        }

        const resize = (rw: number, rh: number) => {
            W = Math.max(1, rw)
            H = Math.max(1, rh)
            const dpr = Math.min(2, window.devicePixelRatio || 1)
            canvas.width = Math.round(W * dpr)
            canvas.height = Math.round(H * dpr)
            const sz = Math.min(W < 640 ? W * 0.6 : W < 1000 ? W * 0.34 : W * 0.24, H * 0.44)
            cw = Math.round(sz)
            ch = Math.round(sz * 1.2)
            gap = cw * 0.12
            gl.viewport(0, 0, canvas.width, canvas.height)
            kick()
        }

        const draw = () => {
            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT)
            const bg = bgRef.current
            gl.uniform2f(U.uRes, W, H)
            gl.uniform2f(U.uSize, cw, ch)
            gl.uniform1f(U.uBend, W < 640 ? bend * 0.4 : W < 1000 ? bend * 0.75 : bend)
            gl.uniform1f(U.uVel, reduce ? 0 : Math.max(-1, Math.min(1, vel * 0.12)))
            gl.uniform1f(U.uLift, W < 640 ? 0.1 : 0.07)
            gl.uniform3f(U.uBg, bg[0], bg[1], bg[2])
            const L = listRef.current
            const n = L.length
            const step = cw + gap
            for (let k = 0; k < n; k++) {
                const o = offsetOf(k, pos, n)
                const x = o * step
                if (Math.abs(x) > W * 0.5 + step * 1.5) continue
                const ua = Math.max(0, Math.min(1, (intro - Math.abs(o) * 0.12) / 0.6))
                const e = 1 - Math.pow(1 - ua, 3)
                const r = tex[L[k]]
                if (!r) continue
                gl.bindTexture(gl.TEXTURE_2D, r.t)
                gl.uniform1f(U.uX, x)
                gl.uniform1f(U.uIntro, e)
                gl.uniform1f(U.uAspect, r.aspect)
                gl.uniform1f(U.uReady, r.ready ? 1 : 0)
                gl.uniform1f(U.uShift, Math.max(-0.05, Math.min(0.05, -o * 0.035)))
                gl.drawArrays(gl.TRIANGLES, 0, grid.length / 2)
            }
        }

        const frame = (t: number) => {
            raf = 0
            const dt = lastFrame ? Math.min(0.05, (t - lastFrame) / 1000) : 1 / 60
            lastFrame = t
            if (intro < 1) {
                if (introStart < 0) introStart = t
                intro = Math.min(1, (t - introStart) / 1400)
            }
            if (!dragging) {
                if (reduce) { pos = target; vel = 0 } else {
                    const k = 11
                    const acc = (target - pos) * k * k - vel * 2 * k
                    vel += acc * dt
                    pos += vel * dt
                }
            }
            const n = listRef.current.length
            const idx = wrap(Math.round(pos), n)
            if (idx !== shown) { shown = idx; setCur(idx) }
            draw()
            const settled = !dragging && Math.abs(target - pos) < 0.0005 && Math.abs(vel) < 0.001 && intro >= 1
            if (settled) { pos = target; vel = 0; draw(); lastFrame = 0 } else if (visible && !disposed) raf = requestAnimationFrame(frame)
        }
        function kick() {
            if (!raf && visible && !disposed) raf = requestAnimationFrame(frame)
        }

        ctl.current.go = (d: number) => { target = Math.round(target) + d; kick() }
        ctl.current.reset = () => {
            pos = 0; target = 0; vel = 0; shown = -1
            intro = isPreview && !reduce ? 0 : 1
            introStart = -1
            loadList()
            kick()
        }

        const onDown = (e: PointerEvent) => {
            if (e.button !== 0) return
            dragging = true
            startX = lastX = e.clientX
            lastT = e.timeStamp
            startPos = pos
            fling = 0
            try { canvas.setPointerCapture(e.pointerId) } catch (err) {}
            canvas.style.cursor = "grabbing"
            kick()
        }
        const onMove = (e: PointerEvent) => {
            if (!dragging) return
            const step = cw + gap
            pos = startPos - (e.clientX - startX) / step
            const sec = Math.max(1, e.timeStamp - lastT) / 1000
            fling = fling * 0.6 + (-(e.clientX - lastX) / step / sec) * 0.4
            vel = fling
            lastX = e.clientX
            lastT = e.timeStamp
            kick()
        }
        const onUp = (e: PointerEvent) => {
            if (!dragging) return
            dragging = false
            canvas.style.cursor = "grab"
            if (Math.abs(e.clientX - startX) < 6) {
                const rect = canvas.getBoundingClientRect()
                const k = Math.round((e.clientX - rect.left - W / 2) / (cw + gap))
                target = Math.round(pos) + k
                vel = 0
            } else {
                target = Math.round(pos + Math.max(-3, Math.min(3, fling * 0.18)))
                vel = fling
            }
            kick()
        }
        const onCancel = () => {
            if (!dragging) return
            dragging = false
            canvas.style.cursor = "grab"
            target = Math.round(pos)
            kick()
        }
        let wheelTimer: any = 0
        const onWheel = (e: WheelEvent) => {
            const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0
            if (!dx) return
            e.preventDefault()
            const px = e.deltaMode === 1 ? dx * 16 : dx
            const step = cw + gap
            pos += px / step
            target = pos
            vel = 0
            kick()
            clearTimeout(wheelTimer)
            wheelTimer = setTimeout(() => { target = Math.round(pos); kick() }, 140)
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight") ctl.current.go(1)
            else if (e.key === "ArrowLeft") ctl.current.go(-1)
            else return
            e.preventDefault()
        }
        canvas.addEventListener("pointerdown", onDown)
        canvas.addEventListener("pointermove", onMove)
        canvas.addEventListener("pointerup", onUp)
        canvas.addEventListener("pointercancel", onCancel)
        root.addEventListener("keydown", onKey)
        root.addEventListener("wheel", onWheel, { passive: false })
        const ro = new ResizeObserver((en) => { const r = en[0].contentRect; resize(r.width, r.height) })
        ro.observe(root)
        const io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) { loadList(); kick() } }, { rootMargin: "400px 0px" })
        io.observe(root)
        const rr = root.getBoundingClientRect()
        resize(rr.width, rr.height)
        if (!isPreview) loadList()

        return () => {
            disposed = true
            cancelAnimationFrame(raf)
            ro.disconnect()
            io.disconnect()
            canvas.removeEventListener("pointerdown", onDown)
            canvas.removeEventListener("pointermove", onMove)
            canvas.removeEventListener("pointerup", onUp)
            canvas.removeEventListener("pointercancel", onCancel)
            root.removeEventListener("keydown", onKey)
            root.removeEventListener("wheel", onWheel)
            clearTimeout(wheelTimer)
            tex.forEach((r) => gl.deleteTexture(r.t))
            gl.deleteBuffer(buf)
            gl.deleteProgram(prog)
        }
    }, [srcKey, bend])

    useEffect(() => { setCur(0); ctl.current.reset() }, [fixed])

    const pick = (g: string) => {
        if (g === filter) return
        setFilter(g)
        setCur(0)
        listRef.current = g ? all.map((it, i) => (it.gite === g ? i : -1)).filter((i) => i >= 0) : all.map((_, i) => i)
        ctl.current.reset()
    }

    const mobile = w < 640
    const n = list.length
    const item = all[list[Math.min(cur, n - 1)]] || {}
    const info = infos.find((g) => g && g.name === item.gite) || {}
    const names: string[] = []
    all.forEach((it) => { if (it.gite && names.indexOf(it.gite) < 0) names.push(it.gite) })

    const tab = (value: string, text: string) => (
        <button
            key={value || "all"}
            onClick={() => pick(value)}
            aria-pressed={filter === value}
            style={{
                border: "1px solid " + (filter === value ? ink : "rgba(235,230,215,0.28)"), cursor: "pointer", borderRadius: 999,
                padding: mobile ? "8px 13px" : "9px 16px", whiteSpace: "nowrap", flex: "0 0 auto",
                background: filter === value ? ink : "transparent", color: filter === value ? background : ink,
                fontFamily: "var(--sans)", fontSize: 11, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase",
                transition: "background .25s, color .25s, border-color .25s",
            }}
        >
            {text}
        </button>
    )

    const arrow = (dir: number) => (
        <button
            aria-label={dir < 0 ? "Photo précédente" : "Photo suivante"}
            onClick={() => ctl.current.go(dir)}
            className="cg-btn"
            style={{ width: 46, height: 46, borderRadius: 999, border: "1px solid rgba(235,230,215,0.3)", background: "rgba(235,230,215,0.08)", color: ink, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}
        >
            {dir < 0 ? "←" : "→"}
        </button>
    )

    return (
        <div
            ref={rootRef}
            tabIndex={0}
            role="region"
            aria-roledescription="carrousel"
            aria-label={label}
            style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: background, color: ink, fontFamily: "var(--sans)", outline: "none" }}
        >
            <style>{"@import url('https://fonts.googleapis.com/css2?family=Marcellus&display=swap');" +
                ".cg-btn{transition:transform .3s cubic-bezier(.3,1.6,.5,1),background .3s}@media (hover:hover){.cg-btn:hover{transform:translateY(-2px);background:rgba(235,230,215,0.18)!important}}" +
                ".cg-tabs{scrollbar-width:none}.cg-tabs::-webkit-scrollbar{display:none}" +
                "@keyframes cgIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}.cg-in>*{animation:cgIn .7s cubic-bezier(.2,.9,.1,1) both}.cg-in>*:nth-child(2){animation-delay:.06s}.cg-in>*:nth-child(3){animation-delay:.12s}" +
                "@media (prefers-reduced-motion: reduce){.cg-in>*{animation:none}}"}</style>
            <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "radial-gradient(60% 55% at 50% 45%, rgba(235,230,215,0.10), rgba(235,230,215,0) 70%)", pointerEvents: "none" }} />
            <canvas ref={canvasRef} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", touchAction: "pan-y", cursor: "grab", display: noGl ? "none" : "block" }} />
            {noGl && srcOf(item.image) ? (
                <img src={srcOf(item.image)} alt={(item.gite || "") + " : " + (item.room || "")} style={{ position: "absolute", left: "50%", top: "46%", width: mobile ? "70%" : "34%", aspectRatio: "5 / 6", objectFit: "cover", borderRadius: 14, transform: "translate(-50%,-50%)" }} />
            ) : null}

            <div style={{ position: "absolute", left: 0, right: 0, top: 0, padding: mobile ? "22px 20px 0" : "34px 48px 0", display: "flex", flexDirection: mobile ? "column" : "row", gap: mobile ? 14 : 20, justifyContent: "space-between", alignItems: mobile ? "stretch" : "center", pointerEvents: "none" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: "Marcellus, serif", fontSize: mobile ? 13 : 15, letterSpacing: "0.16em", textTransform: "uppercase" }}>{label}</span>
                    <span style={{ fontSize: 11, letterSpacing: "0.08em", opacity: 0.6 }}>{hint}</span>
                </div>
                {fixed ? null : <div className="cg-tabs" style={{ display: "flex", gap: 8, overflowX: "auto", pointerEvents: "auto", margin: mobile ? "0 -20px" : 0, padding: mobile ? "0 20px" : 0 }}>
                    {tab("", allLabel)}
                    {names.map((g) => tab(g, g))}
                </div>}
            </div>

            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: mobile ? "0 20px 22px" : "0 48px 36px", display: "flex", flexDirection: mobile ? "column" : "row", gap: mobile ? 16 : 24, justifyContent: "space-between", alignItems: mobile ? "stretch" : "flex-end", pointerEvents: "none" }}>
                <div key={filter + "-" + cur} className={live ? "cg-in" : undefined} aria-live="polite" style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 520, textShadow: "0 2px 18px rgba(40,26,24,0.45)" }}>
                    <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: accent }}>{item.gite}</span>
                    <span style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: mobile ? 34 : 52, lineHeight: 1 }}>{item.room}</span>
                    {info.caption || (info.link && !fixed) ? (
                        <span style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", alignItems: "baseline", fontSize: 13, opacity: 0.9 }}>
                            {info.caption ? <span>{info.caption}</span> : null}
                            {info.link && !fixed ? <a href={info.link} style={{ color: ink, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", fontSize: 11, textDecoration: "underline", textUnderlineOffset: 4, pointerEvents: "auto" }}>{linkLabel} →</a> : null}
                        </span>
                    ) : null}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 18, justifyContent: "space-between", pointerEvents: "auto" }}>
                    <span style={{ fontFamily: "var(--display)", fontSize: 22, fontWeight: 600, minWidth: 74 }}>
                        {pad2(Math.min(cur, n - 1) + 1)} <span style={{ fontSize: 14, opacity: 0.55, fontFamily: "var(--sans)", fontWeight: 400 }}>/ {pad2(n)}</span>
                    </span>
                    <span aria-hidden="true" style={{ width: mobile ? 90 : 130, height: 2, borderRadius: 2, background: "rgba(235,230,215,0.2)", overflow: "hidden" }}>
                        <span style={{ display: "block", height: "100%", width: "100%", background: ink, transformOrigin: "0 50%", transform: "scaleX(" + (n ? (Math.min(cur, n - 1) + 1) / n : 0) + ")", transition: "transform .7s cubic-bezier(.2,.9,.1,1)" }} />
                    </span>
                    {mobile ? null : (
                        <span style={{ display: "flex", gap: 10 }}>
                            {arrow(-1)}
                            {arrow(1)}
                        </span>
                    )}
                </div>
            </div>
        </div>
    )
}

const PHOTO: any = {
    type: ControlType.Object,
    controls: {
        image: { type: ControlType.ResponsiveImage, title: "Photo" },
        gite: { type: ControlType.String, title: "Gîte" },
        room: { type: ControlType.String, title: "Pièce" },
    },
}
const GITE: any = {
    type: ControlType.Object,
    controls: {
        name: { type: ControlType.String, title: "Nom" },
        caption: { type: ControlType.String, title: "Phrase" },
        link: { type: ControlType.Link, title: "Lien" },
    },
}

CarrouselGites.defaultProps = {
    items: [],
    gites: [],
    only: "",
    label: "Les gîtes en images",
    hint: "Glissez pour découvrir",
    allLabel: "Tous",
    linkLabel: "Voir le gîte",
    bend: 0.55,
    background: "#634543",
    ink: "#EBE6D7",
    accent: "#CAB88C",
}

addPropertyControls(CarrouselGites, {
    items: { type: ControlType.Array, title: "Photos", control: PHOTO },
    gites: { type: ControlType.Array, title: "Gîtes", control: GITE },
    only: { type: ControlType.String, title: "Gîte seul" },
    label: { type: ControlType.String, title: "Titre" },
    hint: { type: ControlType.String, title: "Aide" },
    allLabel: { type: ControlType.String, title: "Onglet tous" },
    linkLabel: { type: ControlType.String, title: "Texte du lien" },
    bend: { type: ControlType.Number, title: "Courbure", min: 0, max: 1.2, step: 0.05 },
    background: { type: ControlType.Color, title: "Fond" },
    ink: { type: ControlType.Color, title: "Texte" },
    accent: { type: ControlType.Color, title: "Accent" },
})
