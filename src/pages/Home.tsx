import * as React from "react"
import { useRef } from "react"
import { motion, useScroll, useTransform } from "framer-motion"
import content, { withBase } from "../data/site"
import IntroPinceau from "../framer/IntroPinceau"
import HeroArrivee from "../components/HeroArrivee"
import SliderReperes from "../framer/SliderReperes"
import CarteGoogle from "../framer/CarteGoogle"
import SelecteurActivites from "../framer/SelecteurActivites"
import TabletteMurale from "../components/TabletteMurale"
import { Reveal, SplitText } from "../components/Reveal"

const C: any = content

function img(src: any, w: number): string {
    const s = typeof src === "string" ? src : (src && src.src) || ""
    return s.replace(/\.webp$/, "-" + w + ".webp")
}

function Bandeau() {
    const ref = useRef<HTMLDivElement>(null)
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
    const y = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"])
    return (
        <section ref={ref} className="bandeau">
            <motion.div className="bandeau-photo" style={{ y, backgroundImage: "image-set(url(" + img(C.photos.bandeau, 1024) + ") 1x, url(" + img(C.photos.bandeau, 2048) + ") 2x)" }} aria-hidden="true" />
            <div className="bandeau-voile" aria-hidden="true" />
            <SplitText as="p" className="quote" text="Ici, le temps se compte en chants d’oiseaux, en balades au bord de l’eau et en longues soirées au coin du feu." delay={0.1} />
        </section>
    )
}

// Les quatre plans du film d'arrivée (photos réelles des gîtes, sauf la campagne).
const SCENES = [
    { image: withBase("/images/BTxany3pSa3JBx7BvL3iStT5EFQ.webp"), position: "50% 62%", label: "Le chemin", kicker: "Pays d’Ouche · Normandie", title: "Gîtes de charme\nen Normandie", text: "Trois maisons, trois piscines couvertes, à Neaufles‑Auvergny dans l’Eure." },
    { image: withBase("/images/iBy8XfNZUUxXbZro2zgGB6t87yQ.webp"), position: "50% 45%", label: "La maison", kicker: "Au bout du chemin", title: "De vieux murs pleins d’histoire", text: "Au bout d’un chemin de campagne, nos trois gîtes partagent le même esprit et de grands espaces verts pour souffler." },
    { image: withBase("/images/xOTgbhyYskMeOj9mHzux1Ai6zY.webp"), position: "50% 64%", label: "Le salon", kicker: "À l’intérieur", title: "Des intérieurs chaleureux", text: "En famille, entre amis ou en amoureux, chacun trouve sa maison." },
    { image: withBase("/images/Y3guzdj7Ij2o6VYV6aQ1PEXY.webp"), position: "50% 42%", label: "La piscine", kicker: "Pour la baignade", title: "Trois piscines couvertes", text: "À 1h45 de Paris et à 15 minutes de Center Parcs." },
]

export default function Home() {
    const gites = C.gites as any[]
    return (
        <>
            <IntroPinceau {...C.intro} />
            <HeroArrivee
                caption={C.hero.captionLine1}
                ctaLabel={C.hero.ctaLabel}
                ctaLink="#gites"
                gites={[1, 2, 3].map((i) => ({ name: C.hero["name" + i], link: C.hero["link" + i] }))}
                scenes={SCENES}
            />

            <section className="section" id="intro">
                <div className="content bienvenue">
                    <div className="col-text">
                        <SplitText as="p" className="eyebrow" mode="char" text="Bienvenue" />
                        <SplitText as="h2" className="h2" text="Le calme de la campagne, le confort d’une maison" />
                        <Reveal as="p" className="lead" delay={0.25}>
                            Au bout d’un chemin de campagne, nos trois gîtes partagent le même esprit : de vieux murs pleins d’histoire, des intérieurs chaleureux et de grands espaces verts pour souffler. En famille, entre amis ou en amoureux, chacun trouve sa maison.
                        </Reveal>
                        <div className="chiffres">
                            {[["3", "gîtes de charme"], ["1h45", "de Paris"], ["15 min", "de Center Parcs"]].map(([a, b], i) => (
                                <Reveal key={i} className="chiffre" y={40} scale={0.8} bounce delay={0.2 + i * 0.12}>
                                    <p className="figure">{a}</p>
                                    <p className="small">{b}</p>
                                </Reveal>
                            ))}
                        </div>
                    </div>
                    <Reveal className="bienvenue-photo" y={70} scale={0.9} rotate={-3} bounce duration={1.3} delay={0.15}>
                        <img src={img(C.photos.bienvenue, 1024)} srcSet={img(C.photos.bienvenue, 1024) + " 1024w, " + img(C.photos.bienvenue, 2048) + " 2048w"} sizes="(max-width: 1199px) 100vw, 440px" alt="La campagne normande autour des gîtes" loading="lazy" />
                    </Reveal>
                </div>
            </section>

            <section className="section pale" id="domaine">
                <div className="content localisation">
                    <div className="col-text">
                        <SplitText as="p" className="eyebrow" mode="char" text="Localisation & accès" />
                        <SplitText as="h2" className="h2" text="Neaufles‑Auvergny, entre bocage et forêts" />
                        <Reveal as="p" className="body" delay={0.25}>
                            Le domaine se trouve à Neaufles‑Auvergny (27250), petit village de l’Eure niché dans le pays d’Ouche. Ici, les routes serpentent entre prairies et vergers, la Risle coule à quelques minutes et les grandes forêts normandes invitent à la balade.
                        </Reveal>
                        <SliderReperes {...C.slider} />
                    </div>
                    <Reveal className="carte" x={80} y={0} scale={0.95} bounce duration={1.3} delay={0.15}>
                        <CarteGoogle {...C.map} />
                        <Reveal className="badge" y={24} scale={0.85} bounce delay={0.8}>
                            <img className="toit" src={C.photos.toit} alt="" />
                            <div>
                                <p className="brand-small">Gîtes de Neaufles</p>
                                <p className="small">27250 Neaufles‑Auvergny</p>
                            </div>
                            <a className="btn-label link-underline" href="https://www.google.com/maps/dir/?api=1&destination=Neaufles-Auvergny+27250" target="_blank" rel="noopener">Itinéraire</a>
                        </Reveal>
                    </Reveal>
                </div>
            </section>

            <section className="section" id="gites">
                <div className="content stack-center gap-64">
                    <div className="entete">
                        <SplitText as="p" className="eyebrow center" mode="char" text="Nos maisons" />
                        <SplitText as="h2" className="h2 center" text="Trois gîtes, trois atmosphères" />
                        <Reveal as="p" className="body center" delay={0.25}>
                            Chaque maison a son caractère. Ouvrez une fiche pour découvrir ses photos, sa visite vidéo et tous ses équipements.
                        </Reveal>
                    </div>
                    <div className="grille-gites">
                        {gites.map((g, i) => (
                            <Reveal as="a" key={g.slug} href={withBase("/gites/" + g.slug)} className="carte-gite" y={90} scale={0.94} bounce duration={1.2} delay={0.1 + i * 0.15}>
                                <span className="carte-gite-photo" style={{ backgroundImage: "url(" + img(g.image, 1024) + ")" }} />
                                <span className="carte-gite-voile" />
                                <span className="carte-gite-texte">
                                    <h3 className="card-title light">{g.name}</h3>
                                    <span className="body light-85">{g.tagline}</span>
                                    <span className="carte-gite-infos small light">
                                        <span>{g.guests} voyageurs</span>
                                        <span>{g.bedrooms} chambres</span>
                                    </span>
                                    <span className="btn-label pale-text">Découvrir  →</span>
                                </span>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            <TabletteMurale {...C.tablet} />

            <Bandeau />

            <section className="section pale" id="alentours">
                <div className="content stack-center gap-56">
                    <div className="entete">
                        <SplitText as="p" className="eyebrow center" mode="char" text="Autour des gîtes" />
                        <SplitText as="h2" className="h2 center" text="Que faire autour de Neaufles ?" />
                        <Reveal as="p" className="body center" delay={0.25}>
                            Notre petit guide pour profiter du pays d’Ouche et de ses environs, avec les enfants, à table ou au grand air.
                        </Reveal>
                    </div>
                    <SelecteurActivites {...C.activities} />
                </div>
            </section>
        </>
    )
}
