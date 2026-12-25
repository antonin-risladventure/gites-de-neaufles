/**
 * Remplace le module « framer » hors de Framer.
 * Les composants recopiés depuis Framer importent addPropertyControls, ControlType, RenderTarget et Link :
 * ici, les réglages du panneau Framer ne servent plus, et le site se comporte toujours comme « en aperçu ».
 */
import * as React from "react"
import { withBase } from "./data/site"

export function addPropertyControls(_component: unknown, _controls: unknown) {}

export const ControlType: any = new Proxy({}, { get: (_t, key) => String(key) })

export const RenderTarget = {
    canvas: "CANVAS",
    export: "EXPORT",
    thumbnail: "THUMBNAIL",
    preview: "PREVIEW",
    current: () => "PREVIEW",
}

/** Lien : pose simplement l'adresse sur l'élément <a> enfant. La navigation est gérée par src/router.ts. */
export function Link({ href, children }: { href: any; children: React.ReactElement }) {
    const to = typeof href === "string" ? href : (href && href.href) || "/"
    return React.cloneElement(React.Children.only(children), { href: withBase(to) })
}
