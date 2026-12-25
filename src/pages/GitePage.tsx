import * as React from "react"
import { useEffect, useState } from "react"
import content, { withBase } from "../data/site"
import CarrouselGites from "../framer/CarrouselGites"
import { Reveal, SplitText } from "../components/Reveal"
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
                    <a href={withBase("/#gites")} className="retour btn-label">
                        <IconArrowLeft />Tous les gîtes
                    </a>
                    <div className="titres">
                        <div className="titre">
                            <p className="eyebrow">Gîte de charme · Neaufles‑Auvergny</p>
                            <SplitText as="h1" className="h1-gite" text={gite.name} />
                            <Reveal as="p" className="lead" delay={0.2}>{gite.tagline}</Reveal>
                        </div>
                        <a className="btn btn-foret" href="#contact">Demander les disponibilités</a>
                    </div>
                    <Reveal as="button" className="photo-principale" y={30} delay={0.1} onClick={() => setLightbox(true)} aria-label={"Agrandir la photo de " + gite.name}>
                        <img src={img(gite.image, 2048)} srcSet={img(gite.image, 1024) + " 1024w, " + img(gite.image, 2048) + " 2048w"} sizes="(max-width: 1279px) 100vw, 1200px" alt={"Le gîte " + gite.name + " à Neaufles-Auvergny"} />
                    </Reveal>
                </div>
            </section>

            <div className="carrousel-wrap" id="photos">
                <CarrouselGites {...C.carousel} only={gite.name} />
            </div>

            <section className="section gite-contenu">
                <div className="content stack-start gap-56">
                    <div className="caracteristiques">
                        {feats.map((f, i) => (
                            <Reveal key={i} className="caracteristique" y={30} bounce delay={0.08 * i}>
                                {f.icon}
                                <p className="figure">{f.value}</p>
                                <p className="small">{f.label}</p>
                            </Reveal>
                        ))}
                    </div>
                    <div className="colonnes">
                        <div className="description">
                            <SplitText as="h3" className="card-title" text="Bienvenue à la maison" />
                            {(gite.description as string[]).map((p, i) => <Reveal as="p" key={i} className="lead" delay={0.1 + i * 0.1}>{p}</Reveal>)}
                        </div>
                        <Reveal className="equipements" x={40} y={0} delay={0.15}>
                            <h3 className="card-title">Équipements</h3>
                            <ul className="body">
                                {(gite.equipments as string[]).map((e, i) => <li key={i}>{e}</li>)}
                            </ul>
                        </Reveal>
                    </div>
                </div>
            </section>

            <section className="section pale video">
                <div className="content stack-center gap-36">
                    <div className="entete narrow">
                        <SplitText as="p" className="eyebrow center" mode="char" text="Visite virtuelle" />
                        <SplitText as="h2" className="h2 center" text="La visite en vidéo" />
                    </div>
                    {gite.video ? (
                        <div className="video-frame">
                            <iframe src={"https://www.youtube-nocookie.com/embed/" + String(gite.video).replace(/^.*(?:v=|youtu\.be\/|embed\/)([\w-]{6,}).*$/, "$1")} title={"Visite vidéo du gîte " + gite.name} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                        </div>
                    ) : (
                        <Reveal className="video-a-venir" y={40}>
                            <span className="video-a-venir-photo" style={{ backgroundImage: "url(" + img(gite.image, 1024) + ")" }} />
                            <span className="lecture"><IconPlay color="#634543" /></span>
                            <span className="btn-label blanc">Visite vidéo bientôt disponible</span>
                        </Reveal>
                    )}
                </div>
            </section>

            <section className="section brun">
                <div className="content stack-center gap-24">
                    <p className="eyebrow center pale-text">Réservation</p>
                    <SplitText as="h2" className="h2 center blanc max-760" text={"Envie de séjourner au gîte " + gite.name + " ?"} />
                    <Reveal as="p" className="body center light-80 max-560" delay={0.2}>
                        Indiquez‑nous vos dates et le nombre de voyageurs, nous revenons vers vous rapidement avec les disponibilités et le tarif.
                    </Reveal>
                    <div className="boutons">
                        <a className="btn btn-clair" href="#contact">Demander les disponibilités</a>
                        {gite.booking ? <a className="btn btn-clair" href={gite.booking} target="_blank" rel="noopener">Réserver en ligne</a> : null}
                    </div>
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
