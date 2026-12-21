// Native cursor frames keep the hot spot centered even when pointer input resets on pause.
const frames = new Map<number, string[]>();

export function reloadCursor(size: number, progress: number) {
  let cursors = frames.get(size);
  if (!cursors) {
    const center = Math.floor(size / 2);
    cursors = Array.from({ length: 32 }, (_, i) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="11" fill="none" stroke="#8bdeff" stroke-opacity=".45" stroke-width="2"/>
        <circle cx="16" cy="5" r="3.5" fill="#8bdeff" stroke="#07121c" transform="rotate(${i * 360 / 32} 16 16)"/>
      </svg>`;
      return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${center} ${center}, progress`;
    });
    frames.set(size, cursors);
  }
  return cursors[Math.floor(Math.max(0, progress) * 2 * cursors.length) % cursors.length];
}
