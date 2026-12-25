import * as React from "react"
import { useEffect, useLayoutEffect } from "react"
import content, { withBase } from "./data/site"
import MenuPleinEcran from "./framer/MenuPleinEcran"
import PiedDePageVerre from "./framer/PiedDePageVerre"
import Home from "./pages/Home"
import GitePage from "./pages/GitePage"
import { afterRender, installLinkInterceptor, scrollToHash, usePath } from "./router"

const C: any = content

export default function App() {
    const path = usePath()
    const m = path.match(/^\/gites\/([^/]+)\/?$/)
    const slug = m ? decodeURIComponent(m[1]) : ""
    const gite = slug ? (C.gites as any[]).find((g) => g.slug === slug) : null

    useEffect(() => installLinkInterceptor(), [])

    useEffect(() => {
        document.title = gite
            ? "Gîte " + gite.name + " · Gîtes de Neaufles, Normandie"
            : "Gîtes de Neaufles · Trois gîtes de charme avec piscine couverte en Normandie"
    }, [gite])

    // Après un changement de page : aller à la section demandée (ex. /#gites) ou en haut.
    const first = React.useRef(true)
    useLayoutEffect(() => {
        if (first.current) {
            first.current = false
            if (window.location.hash) setTimeout(() => scrollToHash(window.location.hash, false), 300)
            return
        }
        afterRender()
    }, [path])

    return (
        <div className="site">
            <div className="menu-sticky">
                <MenuPleinEcran {...C.menu} />
            </div>
            <main key={path}>{slug ? <GitePage slug={slug} /> : <Home />}</main>
            <div id="contact" className="ancre-contact" aria-hidden="true" />
            <PiedDePageVerre {...C.footer} />
        </div>
    )
}
