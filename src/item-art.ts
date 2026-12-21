// Original silhouettes on a shared 80 × 48 grid.
const shapes: Record<string, string> = {
  rifle: "M2 19H20L24 14H52V18H68V21H79V25H58L53 29H45L48 39H38L35 29H29L24 38H17L20 26L3 31Z M29 8H46V13H29Z",
  pistol: "M8 10L13 5H68L73 10V21L66 28H37L33 43H15L21 26H12L8 22Z",
  blade: "M4 33L26 24L23 17L28 15L31 21L76 5L65 18L35 30L37 36L32 38L29 32L8 41Z",
  vest: "M25 3H33L36 10H44L47 3H55L59 16L55 22V43H25V22L21 16Z M30 16V23H50V16Z M29 29V38H35V29Z M37 29V38H43V29Z M45 29V38H51V29Z",
  helmet: "M19 26Q19 4 40 4Q61 4 61 26L55 27V38L44 44L32 40L27 29Z M30 21L32 29L51 31L57 21Z",
  boots: "M16 5H34L32 27L39 33V42H12V32L17 26Z M42 5H60L58 26L71 34V42H44Z",
  fieldPack: "M33 4H47V9H55L60 16V41H20V16L25 9H33Z M37 7V9H43V7Z M25 16V20H55V16Z M27 27V37H53V27Z",
  cargoPack: "M32 2H48V7H56L60 16H65V39H59V45H21V39H15V16H20L24 7H32Z M36 5V7H44V5Z M26 12V20H54V12Z M26 25V39H37V25Z M43 25V39H54V25Z",
  fieldKit: "M19 10H31V5H49V10H61V42H19Z M36 14V21H28V29H36V37H44V29H52V21H44V14Z",
  optic: "M12 13H27L32 17H48L54 10H67V37H54L48 31H32L27 35H12Z M34 32H46V40H34Z",
  phaseChip: "M22 7H58V41H22Z M28 12V36H52V12Z M40 14L49 24L40 34L31 24Z M14 12H21V16H14Z M14 22H21V26H14Z M14 32H21V36H14Z M59 12H66V16H59Z M59 22H66V26H59Z M59 32H66V36H59Z",
  relay: "M40 2L60 13V35L40 46L20 35V13Z M40 10L27 18V30L40 38L53 30V18Z M40 16L47 20V28L40 32L33 28V20Z",
  energyCore: "M26 4H54L60 11V37L54 44H26L20 37V11Z M43 7L29 27H39L36 41L52 20H42Z",
  scrap: "M12 21L23 10H60L49 21Z M16 30L22 24H52L63 13L68 19L55 32Z M17 34H56L66 25V32L58 40H17Z",
};

export function icon(name: string) {
  if (name === "flamethrower") return `<svg viewBox="0 0 80 48" aria-hidden="true">
    <path fill="#172638" stroke="currentColor" stroke-width="1.6" d="M3 17H14L19 13H39V18H62V25H38L32 29H24L20 39H13L16 26H8L3 31Z"/>
    <path fill="#88a6b7" d="M17 11H37V24H17Z M40 17H57V22H40Z"/>
    <path stroke="#172638" stroke-width="2" d="M43 16V24M48 16V24M53 16V24"/>
    <path fill="none" stroke="#ffb532" stroke-width="2.5" d="M33 31H53L59 26H67"/>
    <rect fill="#ff5823" x="21" y="7" width="16" height="28" rx="5"/>
    <path stroke="#172638" stroke-width="3" d="M21 14H37M21 28H37"/>
    <path fill="#ffb532" d="M24 5H34V8H24Z M62 14H65V26H62Z"/>
    <path fill="#ff5823" d="M56 15H62V25H56Z M67 24Q62 17 72 10L71 17L78 14Q77 26 67 24Z"/>
    <path fill="#fff2a3" d="M67 23L70 18V21L74 19Q72 25 67 23Z"/>
    <path fill="#84f6ff" d="M65 24H69V27H65Z"/></svg>`;
  if (name === "grenadeLauncher") return `<svg viewBox="0 0 80 48" aria-hidden="true">
    <path fill="#152336" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"
      d="M3 15H8L10 18H20L24 13H39V27H30L26 39H19L22 25H10L6 30H3Z"/>
    <path fill="#7795a7" d="M9 19H21V22H9Z M23 16H32V20H23Z"/>
    <path fill="#152336" stroke="#7795a7" stroke-width="2" d="M54 19H63L66 38H60Z"/>
    <rect x="32" y="13" width="22" height="26" rx="5" fill="#7795a7"/>
    <path stroke="#152336" stroke-width="3" stroke-linecap="round" d="M36 20H51M36 27H51M36 34H51"/>
    <path stroke="#ffaa28" stroke-width="3" d="M35 15V37"/>
    <ellipse cx="52" cy="26" rx="9" ry="13" fill="#d0e2e7" stroke="#152336" stroke-width="1.5"/>
    <g fill="#152336">
      <ellipse cx="52" cy="17.5" rx="2" ry="2.7"/><ellipse cx="57" cy="22" rx="2" ry="2.7"/>
      <ellipse cx="57" cy="30" rx="2" ry="2.7"/><ellipse cx="52" cy="34.5" rx="2" ry="2.7"/>
      <ellipse cx="47" cy="30" rx="2" ry="2.7"/><ellipse cx="47" cy="22" rx="2" ry="2.7"/>
    </g>
    <circle cx="52" cy="26" r="2" fill="#ffaa28"/>
    <path fill="#d0e2e7" d="M22 10H58V14H22Z M26 6H37V10H26Z"/>
    <path fill="#152336" stroke="#7795a7" stroke-width="1.5" d="M53 14H74V22H53Z"/>
    <path stroke="#ffaa28" stroke-width="3" d="M69 14V22"/>
    <ellipse cx="74" cy="18" rx="3" ry="5" fill="#152336" stroke="#d0e2e7" stroke-width="2"/></svg>`;
  if (name === "shotgun") return `<svg viewBox="0 0 80 48" aria-hidden="true">
    <path fill="#293441" stroke="currentColor" stroke-width="2" d="M3 20H19L24 15H42V18H76V24H66V29H37L32 26H28L25 36H19L20 26L3 32Z"/>
    <path fill="#ffbc45" d="M23 17H41V21H20Z M71 17H75V25H71Z"/>
    <path fill="#b0cad9" d="M42 20H70V22H42Z M40 24H60V30H40Z"/>
    <path stroke="#263345" stroke-width="2" d="M44 24V30M48 24V30M52 24V30M56 24V30"/>
    <path fill="#63fbd3" d="M65 14H69V17H65Z"/></svg>`;
  if (name === "pistol") return `<svg viewBox="0 0 80 48" aria-hidden="true">
    <path fill="#293441" stroke="currentColor" stroke-width="2" d="${shapes.pistol}"/>
    <path fill="#edf5fa" d="M33 10H65L58 18H26Z"/><path stroke="#293441" stroke-width="2" d="M50 18l6-8M55 18l6-8"/>
    <path fill="#31f5ff" d="M20 10H26L19 18H13Z"/></svg>`;
  return `<svg viewBox="0 0 80 48" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${shapes[name]}"/>
    <path stroke="#091820" opacity=".45" stroke-width="2" d="M18 23H25 M28 23H32 M37 23H52"/></svg>`;
}
