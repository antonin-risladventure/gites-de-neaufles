import * as React from "react"

/**
 * Nom du site dans la typo du site : « Gîtes de » en grasse (Bricolage), « Neaufles » en italique fine (Instrument Serif).
 * Utilisé dans le menu, le hero, le pied de page, la carte et la tablette.
 */
export function LogoTexte({ text = "Gîtes de Neaufles", className = "", style }: { text?: string; className?: string; style?: React.CSSProperties }) {
    const words = String(text).trim().split(/\s+/)
    const last = words.pop() || ""
    return (
        <span className={"logo-txt" + (className ? " " + className : "")} style={style}>
            <span className="logo-txt-g">{words.join(" ")}</span> <span className="logo-txt-i">{last}</span>
        </span>
    )
}
