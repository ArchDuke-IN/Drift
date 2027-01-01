import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { EMIL_SPRING } from "../lib/motion";
import type { LegalDoc } from "./LegalModal";

const LETTERS = ["D", "r", "i", "f", "t"];
const PALETTE = ["#141413", "#FFFFFF"];

const COLS = 16;
const ROWS = 8;
const CELL = 14;
const GAP = 3;

interface PixelCell {
  col: number;
  row: number;
  color: string;
  delay: number;
}

// Deterministic organic stepped pixel field that tapers toward the center logo
function buildPixelField(): PixelCell[] {
  const cells: PixelCell[] = [];
  for (let col = 0; col < COLS; col++) {
    // Taper density & height from outer edge (col 0) toward inner edge (col 15)
    const t = col / (COLS - 1);
    const maxHeight = Math.round((1 - t * 0.72) * ROWS);
    for (let row = ROWS - 1; row >= ROWS - maxHeight; row--) {
      const hash = (col * 31 + row * 17) % 11;
      // Leave organic breathing gaps near the top/inner edge
      if (row < ROWS - maxHeight + 2 && hash < 4) continue;
      if (t > 0.65 && hash < 5) continue;
      const color = PALETTE[(col * 7 + row * 13) % PALETTE.length];
      cells.push({
        col,
        row,
        color,
        delay: 0.03 + (col * 0.018) + ((ROWS - row) * 0.015),
      });
    }
  }
  return cells;
}

const PIXEL_FIELD = buildPixelField();

function PixelField({ mirror = false }: { mirror?: boolean }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);

  const width = COLS * (CELL + GAP);
  const height = ROWS * (CELL + GAP);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rawX = ((e.clientX - rect.left) / rect.width) * width;
    const x = mirror ? width - rawX : rawX;
    const y = ((e.clientY - rect.top) / rect.height) * height;
    setPointer({ x, y });
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${width} ${height}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPointer(null)}
      aria-hidden="true"
      className={`hidden h-24 w-48 shrink-0 cursor-crosshair sm:block md:h-32 md:w-64 lg:h-36 lg:w-72 ${
        mirror ? "-scale-x-100" : ""
      }`}
    >
      {PIXEL_FIELD.map((cell) => {
        const cx = cell.col * (CELL + GAP) + CELL / 2;
        const cy = cell.row * (CELL + GAP) + CELL / 2;

        let dx = 0;
        let dy = 0;
        let scale = 1;

        if (pointer) {
          const distX = cx - pointer.x;
          const distY = cy - pointer.y;
          const dist = Math.hypot(distX, distY);
          const radius = 58;
          if (dist < radius && dist > 0.1) {
            const force = (1 - dist / radius) * 10;
            dx = (distX / dist) * force;
            dy = (distY / dist) * force - 3;
            scale = 1 + (1 - dist / radius) * 0.28;
          }
        }

        return (
          <motion.rect
            key={`${cell.col}-${cell.row}`}
            x={cell.col * (CELL + GAP)}
            y={cell.row * (CELL + GAP)}
            width={CELL}
            height={CELL}
            rx={2.5}
            fill={cell.color}
            variants={{
              hidden: { opacity: 0, scale: 0.4 },
              visible: {
                opacity: 0.92,
                scale: 1,
                transition: { ...EMIL_SPRING, delay: cell.delay },
              },
            }}
            animate={
              pointer
                ? { x: dx, y: dy, scale, opacity: 1 }
                : { x: 0, y: 0, scale: 1, opacity: 0.92 }
            }
            transition={{ type: "spring", stiffness: 380, damping: 22, mass: 0.5 }}
          />
        );
      })}
    </svg>
  );
}

interface FooterProps {
  onOpenLegal: (doc: Exclude<LegalDoc, null>) => void;
}

export function Footer({ onOpenLegal }: FooterProps) {
  return (
    <footer className="mt-auto w-full bg-[#F5F3EE] px-4 pt-16 pb-10 sm:pt-24 sm:pb-12">
      <div className="mx-auto max-w-5xl">
        {/* Clean Editorial Sublinks Grid */}
        <div className="grid grid-cols-2 gap-8 border-t border-[#E6E3DC]/80 pt-10 text-xs sm:grid-cols-5">
          <div className="col-span-2 sm:col-span-1">
            <span className="font-medium text-[#66645E]">© 2027 Drift</span>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="font-semibold text-[#141413]">Product</span>
            <a href="#studio" className="text-[#66645E] transition-colors hover:text-[#141413]">
              Transfer Studio
            </a>
            <a href="#studio" className="text-[#66645E] transition-colors hover:text-[#141413]">
              QR Pairing
            </a>
            <a href="#studio" className="text-[#66645E] transition-colors hover:text-[#141413]">
              Live Snippets
            </a>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="font-semibold text-[#141413]">Legal</span>
            <button
              type="button"
              onClick={() => onOpenLegal("privacy")}
              className="w-fit text-left text-[#66645E] transition-colors hover:text-[#141413]"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal("terms")}
              className="w-fit text-left text-[#66645E] transition-colors hover:text-[#141413]"
            >
              Terms of Use
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal("cookies")}
              className="w-fit text-left text-[#66645E] transition-colors hover:text-[#141413]"
            >
              Cookie Settings
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="font-semibold text-[#141413]">Compliance</span>
            <button
              type="button"
              onClick={() => onOpenLegal("security")}
              className="w-fit text-left text-[#66645E] transition-colors hover:text-[#141413]"
            >
              E2E Encryption
            </button>
            <span className="text-[#66645E]">Zero cloud storage</span>
            <span className="text-[#66645E]">GDPR data-minimal</span>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="font-semibold text-[#141413]">Links</span>
            <a
              href="https://github.com/ArchDuke-IN/Drift"
              target="_blank"
              rel="noreferrer"
              className="text-[#66645E] transition-colors hover:text-[#141413]"
            >
              GitHub
            </a>
            <a href="#" className="text-[#66645E] transition-colors hover:text-[#141413]">
              Back to top
            </a>
          </div>
        </div>
      </div>

      {/* Wide Footer Band: Interactive Pixel Fields Flanking Centered Drift Lockup */}
      <motion.div
        aria-label="Drift"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        className="mx-auto mt-14 flex max-w-7xl select-none items-end justify-between gap-4 sm:mt-16"
      >
        <PixelField />

        <div className="mx-auto flex items-center justify-center gap-4 sm:gap-6">
          <motion.img
            src="/logo.png"
            alt=""
            aria-hidden="true"
            variants={{
              hidden: { opacity: 0, scale: 0.72, y: 28 },
              visible: {
                opacity: 0.95,
                scale: 1,
                y: 0,
                transition: { ...EMIL_SPRING, delay: 0.04 },
              },
            }}
            className="h-[clamp(3.6rem,11vw,8.2rem)] w-[clamp(3.6rem,11vw,8.2rem)] object-contain"
          />

          <div className="flex overflow-hidden text-[clamp(4rem,14vw,10.5rem)] font-bold leading-none tracking-[-0.055em] text-[#141413]">
            {LETTERS.map((char, idx) => (
              <motion.span
                key={char + idx}
                variants={{
                  hidden: { opacity: 0, y: 64, scale: 0.88 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    transition: {
                      ...EMIL_SPRING,
                      delay: 0.12 + idx * 0.065,
                    },
                  },
                }}
                className="inline-block"
              >
                {char}
              </motion.span>
            ))}
          </div>
        </div>

        <PixelField mirror />
      </motion.div>
    </footer>
  );
}
