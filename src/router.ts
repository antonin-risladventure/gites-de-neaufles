import { useEffect, useState } from "react"
import { stripBase } from "./data/site"

/** Petit routeur maison : deux sortes de pages, l'accueil « / » et les fiches « /gites/:slug ». */
const listeners = new Set<() => void>()
let pendingHash = ""

function barHeight(): number {
    const nav = document.querySelector("nav")
    return nav ? nav.getBoundingClientRect().height : 76
}

export function scrollToHash(hash: string, smooth: boolean) {
    const id = decodeURIComponent(hash.replace(/^#/, ""))
    const el = id ? document.getElementById(id) : null
    if (!el) return false
    const y = el.getBoundingClientRect().top + window.scrollY - barHeight()
    window.scrollTo({ top: Math.max(0, y), behavior: smooth ? "smooth" : "auto" })
    return true
}

export function navigate(to: string) {
    const url = new URL(to, window.location.href)
    const samePage = url.pathname === window.location.pathname
    if (samePage) {
        if (url.hash) {
            history.replaceState(null, "", url.pathname + url.hash)
            scrollToHash(url.hash, true)
        } else {
            history.replaceState(null, "", url.pathname)
            window.scrollTo({ top: 0, behavior: "smooth" })
        }
        return
    }
    history.pushState(null, "", url.pathname + url.hash)
    pendingHash = url.hash
    listeners.forEach((l) => l())
}

/** À appeler une fois la nouvelle page affichée : va à la section demandée, sinon en haut. */
export function afterRender() {
    const hash = pendingHash
    pendingHash = ""
    if (hash) {
        // Laisse le temps aux sections de prendre leur hauteur avant de viser l'ancre.
        requestAnimationFrame(() => { if (!scrollToHash(hash, false)) window.scrollTo(0, 0); setTimeout(() => scrollToHash(hash, false), 250) })
    } else {
        window.scrollTo(0, 0)
    }
}

export function usePath(): string {
    const [path, setPath] = useState(() => stripBase(window.location.pathname))
    useEffect(() => {
        const update = () => setPath(stripBase(window.location.pathname))
        const onPop = () => { pendingHash = window.location.hash; update() }
        listeners.add(update)
        window.addEventListener("popstate", onPop)
        return () => { listeners.delete(update); window.removeEventListener("popstate", onPop) }
    }, [])
    return path
}

/** Intercepte les clics sur les liens internes du site pour changer de page sans recharger. */
export function installLinkInterceptor() {
    const onClick = (e: MouseEvent) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        const a = (e.target as Element | null)?.closest?.("a") as HTMLAnchorElement | null
        if (!a) return
        if (a.target && a.target !== "_self") return
        const href = a.getAttribute("href")
        if (!href || /^(mailto:|tel:|javascript:)/i.test(href)) return
        const url = new URL(href, window.location.href)
        if (url.origin !== window.location.origin) return
        if (/\.(pdf|jpg|png|webp)$/i.test(url.pathname)) return
        e.preventDefault()
        navigate(url.pathname + url.hash)
    }
    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
}
