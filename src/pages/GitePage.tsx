import * as React from "react"
import { useEffect, useState } from "react"
import content, { withBase } from "../data/site"
import CarrouselGites from "../framer/CarrouselGites"
import { Counter, DrawIcon, Eyebrow, Letters, Lines, Para, TickList, Unveil, Volets } from "../components/Motion"
import { Stamp } from "../components/Editorial"
import { IconArrowLeft, IconBath, IconBed, IconPlay, IconRuler, IconUsers } from "../components/Icons"

const C: any = content

function img(src: any, w: number): string {
    const s = typeof src === "string" ? src : (src && src.src) || ""
    return s.replace(/\.webp$/, "-" + w + ".webp")
}

export default function GitePage({ slug }: { slug: string }) {
    const gite = (C.gites as any[]).find((g) => g.slug === slug)
    const [lightbox, setLightbox] = useState(false)

    useEffect(() => {
        if (!lightbox) return
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setLightbox(false) }
        document.addEventListener("keydown", onKey)
        document.documentElement.style.overflow = "hidden"
        return () => { document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = "" }
    }, [lightbox])

    if (!gite) {
        return (
            <section className="section">
                <div className="content stack-center gap-24">
                    <h1 className="h2 center">Ce gîte est introuvable</h1>
                    <a className="btn btn-foret" href={withBase("/#gites")}>Voir les trois gîtes</a>
                </div>
            </section>
        )
    }

    const feats = [
        { icon: <IconUsers />, value: gite.guests, label: "voyageurs" },
        { icon: <IconBed />, value: gite.bedrooms, label: "chambres" },
        { icon: <IconBath />, value: gite.bathrooms, label: "salles de bain" },
        { icon: <IconRuler />, value: gite.surface, label: "m² habitables" },
    ]

    return (
        <>
            <section className="section gite-entete">
                <div className="content stack-start gap-28">
                    <Para as="a" href={withBase("/#gites")} className="retour btn-label" delay={0}>
                        <IconArrowLeft />Tous les gîtes
                    </Para>
                    <div className="titres">
                        <div className="titre">
                            <div className="ed-kick"><span className="ed-num">({String((C.gites as any[]).indexOf(gite) + 1).padStart(2, "0")})</span><Eyebrow text="Gîte de charme · Neaufles‑Auvergny" /></div>
                            <Letters className="h1-gite" text={gite.name} delay={0.15} />
                            <Para className="ed-tagline" delay={0.45}>{gite.tagline}</Para>
                        </div>
                        <Para as="a" className="btn btn-foret" href="#contact" delay={0.6}>Demander les disponibilités</Para>
                    </div>
                    <Volets as="button" className="photo-principale" delay={0.3} onClick={() => setLightbox(true)} aria-label={"Agrandir la photo de " + gite.name}>
                        <img decoding="async" src={img(gite.image, 2048)} srcSet={img(gite.image, 1024) + " 1024w, " + img(gite.image, 2048) + " 2048w"} sizes="(max-width: 1279px) 100vw, 1200px" alt={"Le gîte " + gite.name + " à Neaufles-Auvergny"} />
                    </Volets>
                    <Stamp className="ed-gite-stamp" text={(gite.name + " · Gîte de charme · Normandie · ").toUpperCase()} logo={C.photos.toit} size={150} />
                </div>
            </section>

            <div className="carrousel-wrap" id="photos">
                <CarrouselGites {...C.carousel} only={gite.name} />
            </div>

            <section className="section gite-contenu">
                <div className="content stack-start gap-56">
                    <div className="caracteristiques">
                        {feats.map((f, i) => (
                            <Para as="div" key={i} className="caracteristique" delay={0.08 * i}>
                                <DrawIcon delay={0.15 + 0.1 * i}>{f.icon}</DrawIcon>
                                <p className="figure"><Counter value={f.value} delay={0.2 + 0.1 * i} /></p>
                                <p className="small">{f.label}</p>
                            </Para>
                        ))}
                    </div>
                    <div className="colonnes">
                        <div className="description">
                            <Lines as="h3" className="ed-mid" text="Bienvenue à la *maison*" />
                            {(gite.description as string[]).map((p, i) => <Para key={i} className="lead" delay={0.15 + i * 0.1}>{p}</Para>)}
                        </div>
                        <Para as="div" className="equipements" delay={0.15}>
                            <Lines as="h3" className="ed-mid ed-mid-s" text="Équipements" />
                            <TickList items={gite.equipments as string[]} />
                        </Para>
                    </div>
                </div>
            </section>

            <section className="section pale video">
                <div className="content stack-center gap-36">
                    <div className="entete narrow">
                        <Eyebrow text="Visite virtuelle" center />
                        <Lines className="ed-giant center" text="La visite en *vidéo*" />
                    </div>
                    {gite.video ? (
                        <div className="video-frame">
                            <iframe src={"https://www.youtube-nocookie.com/embed/" + String(gite.video).replace(/^.*(?:v=|youtu\.be\/|embed\/)([\w-]{6,}).*$/, "$1")} title={"Visite vidéo du gîte " + gite.name} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                        </div>
                    ) : (
                        <Unveil className="video-a-venir" delay={0.1}>
                            <img className="video-a-venir-photo m-u-photo" src={img(gite.image, 1024)} alt="" loading="lazy" decoding="async" />
                            <span className="lecture"><IconPlay color="#634543" /></span>
                            <span className="btn-label blanc">Visite vidéo bientôt disponible</span>
                        </Unveil>
                    )}
                </div>
            </section>

            <section className="section brun">
                <div className="content stack-center gap-24">
                    <Eyebrow text="Réservation" center light />
                    <Lines className="ed-giant center blanc max-960" text={"Envie de séjourner au gîte " + gite.name.split(" ").map((w: string) => "*" + w + "*").join(" ") + " ?"} />
                    <Para className="body center light-80 max-560" delay={0.3}>
                        Indiquez‑nous vos dates et le nombre de voyageurs, nous revenons vers vous rapidement avec les disponibilités et le tarif.
                    </Para>
                    <Para as="div" className="boutons" delay={0.45}>
                        <a className="btn btn-clair" href="#contact">Demander les disponibilités</a>
                        {gite.booking ? <a className="btn btn-clair" href={gite.booking} target="_blank" rel="noopener">Réserver en ligne</a> : null}
                    </Para>
                </div>
            </section>

            {lightbox ? (
                <div className="lightbox" role="dialog" aria-modal="true" aria-label={"Photo du gîte " + gite.name} onClick={() => setLightbox(false)}>
                    <img src={img(gite.image, 2048)} alt={"Le gîte " + gite.name} />
                </div>
            ) : null}
        </>
    )
}
