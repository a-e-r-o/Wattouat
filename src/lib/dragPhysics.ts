/** Distance totale du drag strip en mètres (équivalent quart de mile) */
export const RACE_DIST = 400;

/**
 * Décélération de freinage en m/s².
 * Correspond à ~1 g, valeur réaliste pour un freinage d'urgence sur asphalte sec.
 */
export const BRAKE_G = 10;

/**
 * Paramètres du modèle de loi-puissance pour la phase d'accélération :
 *
 *   s(t) = C · t^α
 *
 * où s est la position (m) et t le temps (s).
 * α (alpha) contrôle la "forme" de la courbe : plus α est proche de 1,
 * plus l'accélération est linéaire ; plus il est grand, plus elle est vive au départ.
 * C est le coefficient d'échelle calculé pour que s(tQM) = RACE_DIST.
 */
export interface Phys {
  /** Exposant de la loi-puissance — détermine la progressivité de l'accélération */
  alpha: number;
  /** Coefficient d'échelle tel que C · tQM^α = RACE_DIST */
  C: number;
  /** Temps au 400m en secondes — marque la fin de la phase d'accélération */
  tQM: number;
}

/**
 * Construit un modèle `Phys` calibré sur deux mesures constructeurs :
 * @param t100 - Temps 0-100 km/h en secondes
 * @param tQM  - Temps au 400m en secondes
 *
 * Méthode : dichotomie sur l'exposant α.
 * La dérivée du modèle s(t) = C·t^α donne la vitesse :
 *   v(t) = α · C · t^(α-1)
 * On cherche α tel que v(t100) = 100/3.6 m/s tout en respectant s(tQM) = 400m.
 * C est ensuite déduit directement depuis la contrainte de position.
 */
export function buildPhys(t100: number, tQM: number): Phys {
  const tgt = 100 / 3.6; // Vitesse cible au 0-100 : 27.778 m/s

  // Dichotomie sur α dans l'intervalle [1.05 ; 4]
  // L'inégalité testée est : v(t100) > tgt <=> α·C·t100^(α-1) > tgt
  // En substituant C = 400/tQM^α on obtient :
  //   α · 400 · t100^(α-1) / tQM^α > tgt
  let lo = 1.05,
    hi = 4;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    (m * RACE_DIST * t100 ** (m - 1)) / tQM ** m > tgt
      ? (hi = m) // v(t100) trop grande → réduire α
      : (lo = m); // v(t100) trop petite → augmenter α
  }
  const alpha = (lo + hi) / 2;
  // C est calculé pour que s(tQM) = RACE_DIST
  return { alpha, C: RACE_DIST / tQM ** alpha, tQM };
}

/**
 * Simule la position et la vitesse d'un véhicule à l'instant `t`.
 * Retourne `[position (m), vitesse (m/s)]`.
 *
 * Deux phases :
 *
 * 1. **Accélération** (0 ≤ t ≤ tQM) — loi-puissance :
 *      s(t) = C · t^α
 *      v(t) = α · C · t^(α-1)  (dérivée analytique de s)
 *
 * 2. **Freinage** (t > tQM) — décélération constante BRAKE_G :
 *      vf = vitesse instantanée à t = tQM (vitesse de passage de la ligne)
 *      dt = t - tQM  (temps écoulé depuis la ligne)
 *      s(t) = RACE_DIST + vf·dt - ½·BRAKE_G·dt²
 *      v(t) = max(0, vf - BRAKE_G·dt)  (clampé à 0 : la voiture ne recule pas)
 */
export function sim(t: number, p: Phys): [number, number] {
  if (t <= 0) return [0, 0];

  if (t <= p.tQM) {
    // Phase d'accélération : loi-puissance
    return [
      Math.min(p.C * t ** p.alpha, RACE_DIST), // position, plafonnée à 400m
      p.alpha * p.C * t ** (p.alpha - 1),       // vitesse (dérivée de s)
    ];
  }

  // Phase de freinage : cinématique à décélération constante
  const vf = p.alpha * p.C * p.tQM ** (p.alpha - 1); // vitesse à la ligne d'arrivée
  const dt = t - p.tQM;                               // temps depuis la ligne
  return [
    RACE_DIST + vf * dt - 0.5 * BRAKE_G * dt ** 2,
    Math.max(0, vf - BRAKE_G * dt), // vitesse nulle une fois arrêté
  ];
}
