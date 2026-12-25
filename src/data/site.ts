import raw from "./content.json"

/**
 * Adresse de base du site. En local c'est « / » ; sur GitHub Pages le site vit dans un sous-dossier
 * (ex. /gites-de-neaufles/), donc toutes les adresses internes (photos, pages) doivent être préfixées.
 */
export const BASE = (import.meta as any).env.BASE_URL.replace(/\/$/, "")

export function withBase(p: string): string {
    if (!BASE || typeof p !== "string" || p.charAt(0) !== "/" || p.charAt(1) === "/") return p
    if (p === BASE || p.indexOf(BASE + "/") === 0) return p
    return BASE + p
}

export function stripBase(p: string): string {
    if (BASE && (p === BASE || p.indexOf(BASE + "/") === 0)) return p.slice(BASE.length) || "/"
    return p
}

function walk(v: any): any {
    if (typeof v === "string") {
        return v === "/" || /^\/(images|gites)\//.test(v) || v.indexOf("/#") === 0 || /^\/[\w-]+\.(png|webp|jpg)$/.test(v) ? withBase(v) : v
    }
    if (Array.isArray(v)) return v.map(walk)
    if (v && typeof v === "object") {
        const o: any = {}
        for (const k in v) o[k] = walk(v[k])
        return o
    }
    return v
}

const content: any = walk(raw)
export default content
