import { useEffect, useState } from "react"

/** Vrai quand l'élément arrive à moins de `margin` pixels de l'écran : sert à ne charger les grandes photos de fond qu'au dernier moment. */
export function useNear(ref: { current: Element | null }, margin = 900): boolean {
    const [near, setNear] = useState(false)
    useEffect(() => {
        const el = ref.current
        if (!el || near) return
        if (typeof IntersectionObserver === "undefined") { setNear(true); return }
        const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { setNear(true); io.disconnect() } }, { rootMargin: margin + "px 0px" })
        io.observe(el)
        return () => io.disconnect()
    }, [near])
    return near
}
