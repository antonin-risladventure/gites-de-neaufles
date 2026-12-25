import * as React from "react"

/** Icônes au trait (même style que le jeu d'icônes utilisé dans Framer). */
const base = (size: number, color: string, sw = 1.5) => ({
    width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: sw,
    strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
})

export const IconArrowLeft = ({ size = 16, color = "currentColor" }) => (
    <svg {...base(size, color)}><path d="M19 12H5" /><path d="M12 19l-7-7 7-7" /></svg>
)
export const IconUsers = ({ size = 24, color = "currentColor" }) => (
    <svg {...base(size, color)}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
)
export const IconBed = ({ size = 24, color = "currentColor" }) => (
    <svg {...base(size, color)}><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8" /><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4" /><path d="M12 4v6" /><path d="M2 18h20" /></svg>
)
export const IconBath = ({ size = 24, color = "currentColor" }) => (
    <svg {...base(size, color)}><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.68 3 4 3.68 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" /><path d="M10 5 8 7" /><path d="M2 12h20" /><path d="M7 19v2" /><path d="M17 19v2" /></svg>
)
export const IconRuler = ({ size = 24, color = "currentColor" }) => (
    <svg {...base(size, color)}><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" /><path d="m14.5 12.5 2-2" /><path d="m11.5 9.5 2-2" /><path d="m8.5 6.5 2-2" /><path d="m17.5 15.5 2-2" /></svg>
)
export const IconPlay = ({ size = 28, color = "currentColor" }) => (
    <svg {...base(size, color)}><polygon points="6 3 20 12 6 21 6 3" /></svg>
)
export const IconClose = ({ size = 18, color = "currentColor" }) => (
    <svg {...base(size, color, 1.8)}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
)
