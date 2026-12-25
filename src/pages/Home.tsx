import * as React from "react"
import { useRef } from "react"
import { motion, useScroll, useTransform } from "framer-motion"
import content, { withBase } from "../data/site"
import IntroPinceau from "../framer/IntroPinceau"
import HeroLuxe from "../components/HeroLuxe"
import SliderReperes from "../framer/SliderReperes"
import CarteGoogle from "../framer/CarteGoogle"
import SelecteurActivites from "../framer/SelecteurActivites"
import TabletteMurale from "../components/TabletteMurale"
import { Reveal } from "../components/Reveal"
import { Eyebrow, Lines, Marquee, Para, ScrollWords, Volets } from "../components/Motion"
import { BigFigure, GitesHorizontal, Stamp } from "../components/Editorial"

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
            <span className="ed-guillemet" aria-hidden="true">“</span>
            <Stamp className="ed-bandeau-stamp" text="LE TEMPS RALENTIT ICI · LE TEMPS RALENTIT ICI · " logo={C.photos.toit} size={130} dark />
            <ScrollWords className="quote" text="Ici, le temps se compte en chants d’oiseaux, en balades au bord de l’eau et en longues soirées au coin du feu." />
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
            <HeroLuxe
                photos={[
                    { image: withBase("/images/Y3guzdj7Ij2o6VYV6aQ1PEXY.webp"), position: "50% 45%", label: "La Vallée · la piscine" },
                    { image: withBase("/images/iBy8XfNZUUxXbZro2zgGB6t87yQ.webp"), position: "50% 50%", label: "La Marnière" },
                    { image: withBase("/images/MkNl7LVe8CoLW7Q9x9En1yDo2M.webp"), position: "50% 55%", label: "Le Grand Clos · la piscine" },
                    { image: withBase("/images/xOTgbhyYskMeOj9mHzux1Ai6zY.webp"), position: "50% 60%", label: "La Vallée · le salon" },
                ]}
                gites={[1, 2, 3].map((i) => ({ name: C.hero["name" + i], link: C.hero["link" + i] }))}
                kicker="Neaufles‑Auvergny · Normandie"
                title="Gîtes de charme"
                accent="en Normandie"
                text="Trois maisons, trois piscines couvertes, au bout d’un chemin de campagne. À 1h45 de Paris."
                ctaLabel={C.hero.ctaLabel}
                ctaLink="#gites"
            />

            <section className="section ed-sec" id="intro">
                <div className="content ed-manifeste">
                    <div className="ed-kick"><span className="ed-num">(01)</span><Eyebrow text="Bienvenue" /></div>
                    <div className="ed-bv">
                        <Lines className="ed-giant ed-bv-titre" text="Le *calme* de la campagne, le confort d’une *maison*" />
                        <div className="ed-bv-photo">
                            <Volets className="ed-bv-arche" delay={0.15}>
                                <img src={img(C.photos.bienvenue, 1024)} srcSet={img(C.photos.bienvenue, 1024) + " 1024w, " + img(C.photos.bienvenue, 2048) + " 2048w"} sizes="(max-width: 809px) 90vw, 420px" alt="La campagne normande autour des gîtes" loading="lazy" />
                            </Volets>
                        </div>
                    </div>
                    <div className="ed-manifeste-bas">
                        <Stamp text="GÎTES DE NEAUFLES · PAYS D’OUCHE · NORMANDIE · " logo={C.photos.toit} />
                        <Para className="lead ed-manifeste-texte" delay={0.2}>
                            Au bout d’un chemin de campagne, nos trois gîtes partagent le même esprit : de vieux murs pleins d’histoire, des intérieurs chaleureux et de grands espaces verts pour souffler. En famille, entre amis ou en amoureux, chacun trouve sa maison.
                        </Para>
                        <Para as="div" className="ed-figs" delay={0}>
                            <BigFigure value="3" label="gîtes de charme" delay={0.2} />
                            <BigFigure value="1h45" label="de Paris" delay={0.35} />
                            <BigFigure value="15 min" label="de Center Parcs" delay={0.5} />
                        </Para>
                    </div>
                </div>
            </section>

            <section className="section pale ed-sec" id="domaine">
                <div className="content ed-loc">
                    <div className="ed-kick"><span className="ed-num">(02)</span><Eyebrow text="Localisation & accès" /></div>
                    <h2 className="ed-loc-titre" aria-label="Neaufles‑Auvergny, entre bocage et forêts">
                        <Lines as="span" className="ed-giant ed-l1" text="Neaufles‑" />
                        <Lines as="span" className="ed-giant ed-l2" text="Auvergny," />
                        <Lines as="span" className="ed-giant ed-l3" text="entre *bocage* et *forêts*" />
                    </h2>
                    <div className="ed-loc-grille">
                        <div className="ed-loc-texte">
                            <Para className="body" delay={0.3}>
                                Le domaine se trouve à Neaufles‑Auvergny (27250), petit village de l’Eure niché dans le pays d’Ouche. Ici, les routes serpentent entre prairies et vergers, la Risle coule à quelques minutes et les grandes forêts normandes invitent à la balade.
                            </Para>
                            <Para as="div" delay={0.45} className="slider-wrap"><SliderReperes {...C.slider} /></Para>
                        </div>
                        <div className="carte-wrap ed-arche-wrap">
                            <Volets className="carte ed-arche" delay={0.1}>
                                <CarteGoogle {...C.map} />
                            </Volets>
                            <Reveal className="badge" y={24} scale={0.85} bounce delay={1.3}>
                                <img className="toit" src={C.photos.toit} alt="" />
                                <div>
                                    <p className="brand-small">Gîtes de Neaufles</p>
                                    <p className="small">27250 Neaufles‑Auvergny</p>
                                </div>
                                <a className="btn-label link-underline" href="https://www.google.com/maps/dir/?api=1&destination=Neaufles-Auvergny+27250" target="_blank" rel="noopener">Itinéraire</a>
                            </Reveal>
                        </div>
                    </div>
                </div>
            </section>

            <GitesHorizontal
                gites={gites.map((g) => ({ ...g, href: withBase("/gites/" + g.slug) }))}
                header={
                    <>
                        <div className="ed-kick"><span className="ed-num">(03)</span><Eyebrow text="Nos maisons" /></div>
                        <Lines className="ed-giant" text="Trois gîtes, trois *atmosphères*" />
                        <Para className="body" delay={0.3}>
                            Chaque maison a son caractère. Ouvrez une fiche pour découvrir ses photos, sa visite vidéo et tous ses équipements.
                        </Para>
                        <span className="ed-ghint btn-label" aria-hidden="true">Continuez à défiler <span>→</span></span>
                    </>
                }
            />

            <TabletteMurale {...C.tablet} />

            <Bandeau />

            <section className="section pale" id="alentours">
                <Marquee items={["Center Parcs", "Manufacture Bohin", "Saint‑Évroult", "L’Aigle", "La Risle", "Pays d’Ouche"]} logo={C.photos.toit} />
                <div className="content stack-center gap-56">
                    <div className="ed-alent-tete">
                        <div className="ed-kick"><span className="ed-num">(04)</span><Eyebrow text="Autour des gîtes" /></div>
                        <Lines className="ed-giant" text="Que faire autour de *Neaufles* ?" />
                        <Para className="body ed-alent-texte" delay={0.3}>
                            Notre petit guide pour profiter du pays d’Ouche et de ses environs, avec les enfants, à table ou au grand air.
                        </Para>
                    </div>
                    <Para as="div" delay={0.2} className="selecteur-wrap"><SelecteurActivites {...C.activities} /></Para>
                </div>
            </section>
        </>
    )
}
