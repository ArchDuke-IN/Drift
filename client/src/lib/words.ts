const ADJECTIVES = [
  "amber", "brisk", "cedar", "clear", "cobalt", "crisp", "dawn", "dusk",
  "ember", "faint", "flint", "frost", "glass", "gold", "grand", "green",
  "ivory", "linen", "lunar", "maple", "misty", "mossy", "north", "ochre",
  "olive", "paper", "pearl", "pine", "plain", "quiet", "rapid", "river",
  "sage", "sandy", "sharp", "slate", "solar", "solid", "south", "stone",
  "still", "swift", "terra", "tidal", "warm", "wild"
];

const NOUNS = [
  "acorn", "atlas", "badge", "beach", "birch", "bloom", "brook", "cairn",
  "cloud", "coast", "coral", "crane", "creek", "crest", "delta", "drift",
  "dune", "eagle", "field", "finch", "fjord", "flame", "flora", "forge",
  "glade", "grove", "haven", "heron", "ridge", "orbit", "otter", "pebble",
  "petal", "plume", "prism", "pulse", "quail", "quartz", "raven", "reed",
  "shell", "shore", "spark", "spire", "trail", "vault", "waves", "wren"
];

export function generateRoomCode(): string {
  const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${pick(ADJECTIVES)}-${pick(NOUNS)}-${pick(NOUNS)}-${num}`;
}

export function getRoomFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const room = params.get("room");
  return room ? room.trim().toLowerCase() : null;
}

export function buildRoomUrl(room: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set("room", room);
  return url.toString();
}
