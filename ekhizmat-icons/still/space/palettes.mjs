/* Colour by material. One base colour (OKLCH) gives three steps: lit leans to the sun's
   yellow, deep leans to blue and loses a little strength. No pastels, nothing near neon. */
const turn = (h, to, k) => h + ((((to - h) % 360) + 540) % 360 - 180) * k;
export const tone = (L, C, h, up = .1, down = .17) => [[Math.min(.985, L + up), C * .97, turn(h, 85, .07)], [L - .035, C, h], [L - down, C * .88, turn(h, 285, .1)]];
const ivory = tone(.9, .03, 85, .06, .2), paper = tone(.95, .012, 85, .035, .17), ink = tone(.34, .035, 275, .09, .1), brass = tone(.74, .125, 78, .1, .2), hall = tone(.9, .09, 86, .04, .08);

export const PALETTES = {
  /* pomegranate, tile blue, turquoise paint, plaster, brick, brass */
  natural: {
    car: { shade: '#2b3558', c: [tone(.55, .105, 247), ink, tone(.84, .04, 225, .07, .24), hall, ivory, paper] },
    wedding: { shade: '#4a2030', c: [tone(.51, .14, 22), tone(.45, .075, 258), brass] },
    home: { shade: '#4a3a34', c: [tone(.87, .035, 78, .07, .2), tone(.52, .085, 200), hall, brass, tone(.6, .1, 44), tone(.5, .09, 40)] },
    job: { shade: '#23392f', c: [tone(.56, .085, 150), ink, paper, tone(.6, .15, 32)] },
    baby: { shade: '#46331f', c: [tone(.52, .075, 50), tone(.75, .13, 74), paper, tone(.54, .14, 24)] },
    biz: { shade: '#33402f', c: [tone(.66, .08, 62), tone(.54, .095, 155), ivory, tone(.52, .155, 24), tone(.75, .14, 64), tone(.8, .11, 100)] },
    ret: { shade: '#3c2f3c', c: [tone(.58, .08, 55), tone(.46, .1, 340), tone(.76, .12, 76), paper, tone(.47, .115, 258), tone(.6, .11, 55)] } },
  /* ochre, terracotta, olive, walnut, cream */
  earth: {
    car: { shade: '#4a3526', c: [tone(.73, .135, 76), tone(.33, .03, 50, .09, .1), tone(.85, .025, 200, .07, .24), paper, ivory, paper] },
    wedding: { shade: '#4a2a22', c: [tone(.56, .125, 40), tone(.52, .06, 125), brass] },
    home: { shade: '#3e3427', c: [tone(.62, .055, 130), tone(.46, .07, 52), hall, brass, tone(.8, .05, 75), tone(.68, .06, 65)] },
    job: { shade: '#4a2c22', c: [tone(.53, .115, 34), tone(.36, .035, 50, .09, .1), paper, tone(.5, .07, 200)] } },
  /* tomato, cobalt, emerald, sunflower on white */
  bright: {
    car: { shade: '#4a1f28', c: [tone(.62, .185, 29), ink, tone(.86, .045, 230, .06, .24), hall, ivory, paper] },
    wedding: { shade: '#2a2f5a', c: [tone(.5, .16, 262), tone(.6, .17, 5), brass] },
    home: { shade: '#28325c', c: [paper, tone(.54, .17, 260), hall, brass, tone(.66, .115, 165), tone(.57, .11, 170)] },
    job: { shade: '#1f4038', c: [tone(.6, .125, 162), ink, paper, tone(.63, .19, 27)] } },
};
