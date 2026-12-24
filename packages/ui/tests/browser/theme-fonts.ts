// The theme's own font, for browser tests that depend on its letter widths. Import it before the fixture renders.
import "../../../../fonts/fonts.css";

await Promise.all([...document.fonts].filter(face => face.family.includes("Hack")).map(face => face.load()));
