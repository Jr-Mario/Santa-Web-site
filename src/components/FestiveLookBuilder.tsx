import { useMemo, useState } from 'react';
import { RotateCcw, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext.tsx';
import type { Product } from '../types.ts';
import { formatINR } from '../utils/format.ts';
import { ProductImage } from './ProductImage.tsx';

type LightMode = 'champagne' | 'classic' | 'amber' | 'off';
type PaletteKey = 'crimson-gold' | 'champagne-frost' | 'emerald-brass' | 'midnight-silver';

interface OrnamentSlot {
  id: number;
  x: number;
  y: number;
  size: number;
}

const ORNAMENT_SLOTS: OrnamentSlot[] = [
  { id: 1, x: 180, y: 122, size: 8 },
  { id: 2, x: 152, y: 162, size: 9 },
  { id: 3, x: 208, y: 166, size: 8 },
  { id: 4, x: 178, y: 196, size: 10 },
  { id: 5, x: 126, y: 214, size: 9 },
  { id: 6, x: 232, y: 218, size: 9 },
  { id: 7, x: 156, y: 244, size: 10 },
  { id: 8, x: 204, y: 248, size: 10 },
  { id: 9, x: 112, y: 278, size: 10 },
  { id: 10, x: 246, y: 280, size: 9 },
  { id: 11, x: 146, y: 298, size: 11 },
  { id: 12, x: 184, y: 292, size: 10 },
  { id: 13, x: 222, y: 302, size: 11 },
  { id: 14, x: 96, y: 336, size: 10 },
  { id: 15, x: 132, y: 344, size: 11 },
  { id: 16, x: 174, y: 340, size: 12 },
  { id: 17, x: 216, y: 348, size: 11 },
  { id: 18, x: 262, y: 338, size: 10 },
];

const LIGHT_SPOTS = [
  [172, 108], [190, 128], [162, 146], [198, 152], [140, 178],
  [178, 176], [218, 182], [122, 204], [158, 212], [196, 214],
  [236, 210], [142, 236], [180, 238], [218, 240], [116, 266],
  [154, 272], [192, 268], [234, 272], [104, 314], [144, 318],
  [184, 316], [224, 320], [254, 316], [92, 358], [134, 362],
  [178, 360], [222, 362], [268, 356],
];

const LIGHT_OPTIONS: { key: LightMode; label: string; colors: string[] }[] = [
  { key: 'champagne', label: 'Warm Champagne', colors: ['#FFF0C2', '#F3D289', '#FFE7AD'] },
  { key: 'classic', label: 'Classic Festive', colors: ['#F3C969', '#D9534F', '#6EC48C', '#FFF0C2'] },
  { key: 'amber', label: 'Candlelight', colors: ['#F5B041', '#F8C471', '#E59866'] },
  { key: 'off', label: 'Lights Off', colors: [] },
];

const PALETTES: { key: PaletteKey; label: string; swatches: string[]; ornamentQuery: string }[] = [
  { key: 'crimson-gold', label: 'Crimson & Gold', swatches: ['#B91C22', '#E0B34E', '#C9443E'], ornamentQuery: 'bauble' },
  { key: 'champagne-frost', label: 'Champagne Frost', swatches: ['#FAF3E0', '#E0B34E', '#C8C2B2'], ornamentQuery: 'glass' },
  { key: 'emerald-brass', label: 'Emerald & Brass', swatches: ['#2E7D5B', '#B88A2E', '#E0B34E'], ornamentQuery: 'brass' },
  { key: 'midnight-silver', label: 'Midnight & Pearl', swatches: ['#2C3E50', '#E4E7EC', '#E0B34E'], ornamentQuery: 'star' },
];

interface FestiveLookBuilderProps {
  products: Product[];
}

export function FestiveLookBuilder({ products }: FestiveLookBuilderProps) {
  const { addToCart, notify } = useShop();
  const [lightMode, setLightMode] = useState<LightMode>('champagne');
  const [paletteKey, setPaletteKey] = useState<PaletteKey>('crimson-gold');
  const [showGarland, setShowGarland] = useState(true);
  const [showTopper, setShowTopper] = useState(true);
  const [placedIds, setPlacedIds] = useState<number[]>([1, 2, 3, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18]);

  const activePalette = PALETTES.find((p) => p.key === paletteKey) || PALETTES[0];
  const activeLights = LIGHT_OPTIONS.find((l) => l.key === lightMode) || LIGHT_OPTIONS[0];

  const toggleOrnament = (id: number) => {
    setPlacedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSurpriseMe = () => {
    const randomLights = LIGHT_OPTIONS.filter((l) => l.key !== 'off');
    setLightMode(randomLights[Math.floor(Math.random() * randomLights.length)].key);
    setPaletteKey(PALETTES[Math.floor(Math.random() * PALETTES.length)].key);
    setShowGarland(Math.random() > 0.2);
    setShowTopper(true);
    const chosen = ORNAMENT_SLOTS.filter(() => Math.random() > 0.28).map((s) => s.id);
    setPlacedIds(chosen.length >= 8 ? chosen : ORNAMENT_SLOTS.slice(0, 12).map((s) => s.id));
  };

  // Match real catalogue items for "Shop This Look"
  const matchedLook = useMemo(() => {
    const findFirst = (predicate: (p: Product) => boolean) => products.find(predicate);
    const tree =
      findFirst((p) => p.slug === 'royal-nordmann-fir-tree-7ft') ||
      findFirst((p) => p.categoryName.toLowerCase().includes('tree'));
    const ornaments =
      findFirst(
        (p) =>
          p.categoryName.toLowerCase().includes('ornament') &&
          p.name.toLowerCase().includes(activePalette.ornamentQuery)
      ) ||
      findFirst((p) => p.categoryName.toLowerCase().includes('ornament'));
    const lights =
      findFirst((p) => p.slug === 'warm-champagne-copper-micro-leds-20m') ||
      findFirst((p) => p.categoryName.toLowerCase().includes('light'));
    const collar =
      findFirst((p) => p.slug === 'woven-dark-brass-tree-collar') ||
      findFirst((p) => p.categoryName.toLowerCase().includes('accessor'));

    const list: Product[] = [];
    for (const item of [tree, ornaments, lightMode === 'off' ? undefined : lights, collar]) {
      if (item && !list.some((x) => x.id === item.id)) list.push(item);
    }
    return list;
  }, [products, activePalette.ornamentQuery, lightMode]);

  const lookTotal = matchedLook.reduce((sum, p) => sum + (p.discountPrice ?? p.price), 0);

  const handleAddCompleteLook = () => {
    const inStock = matchedLook.filter((p) => p.stock > 0);
    if (inStock.length === 0) return;
    inStock.forEach((p, idx) => addToCart(p, 1, idx === inStock.length - 1));
    notify(`Added ${inStock.length} curated pieces from your tree design.`);
  };

  return (
    <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 pt-16 lg:pt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#F49A93] font-medium mb-2">
            Interactive Studio
          </p>
          <h2 className="font-display text-3xl sm:text-4xl text-[#F2CA68]">
            Style Your Christmas Tree
          </h2>
        </div>
        <p className="text-sm text-[#C8D1C6] max-w-md">
          Tap the branches to place or remove baubles, switch lighting warmth, and add the matching collection straight to your bag.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_1fr] bg-[#113829] border border-[#215A42] overflow-hidden">
        {/* Interactive Tree Stage */}
        <div className="relative holiday-velvet-bg px-6 py-8 sm:p-10 flex flex-col items-center justify-between min-h-[480px]">
          <div className="w-full flex items-center justify-between text-xs text-[#FFFDF8]/80 mb-2">
            <span className="tabular-nums">
              {placedIds.length} of {ORNAMENT_SLOTS.length} baubles placed
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSurpriseMe}
                className="inline-flex items-center gap-1.5 text-[#E0B34E] hover:text-white transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Shuffle style</span>
              </button>
              <button
                type="button"
                onClick={() => setPlacedIds([])}
                className="inline-flex items-center gap-1 text-[#FFFDF8]/70 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <svg
            viewBox="0 0 360 440"
            className="w-full max-w-[340px] h-auto select-none"
            role="img"
            aria-label="Interactive Christmas tree decorator"
          >
            <defs>
              <linearGradient id="treeTierGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2A6E50" />
                <stop offset="100%" stopColor="#143D2C" />
              </linearGradient>
              <linearGradient id="collarGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#8E6F2F" />
                <stop offset="50%" stopColor="#E0B34E" />
                <stop offset="100%" stopColor="#7C5E22" />
              </linearGradient>
              <radialGradient id="topperGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFEFA8" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#FFEFA8" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Warm ambient floor halo */}
            <ellipse
              cx="180"
              cy="416"
              rx="116"
              ry="14"
              fill={lightMode === 'off' ? 'rgba(0,0,0,0.28)' : 'rgba(216,182,107,0.2)'}
            />

            {/* Arch frame outline */}
            <path
              d="M 42 416 L 42 180 A 138 138 0 0 1 318 180 L 318 416"
              fill="none"
              stroke="rgba(216,182,107,0.2)"
              strokeWidth="1"
            />

            {/* Trunk & woven brass collar */}
            <rect x="166" y="366" width="28" height="22" fill="#4E3524" />
            <path d="M 142 380 L 218 380 L 212 414 L 148 414 Z" fill="url(#collarGrad)" />
            <line x1="145" y1="391" x2="215" y2="391" stroke="#6B501D" strokeWidth="1" opacity="0.6" />
            <line x1="147" y1="402" x2="213" y2="402" stroke="#6B501D" strokeWidth="1" opacity="0.6" />

            {/* Tree layered pine boughs */}
            <polygon points="180,68 124,162 236,162" fill="url(#treeTierGrad)" />
            <polygon points="180,122 102,232 258,232" fill="url(#treeTierGrad)" />
            <polygon points="180,180 82,306 278,306" fill="url(#treeTierGrad)" />
            <polygon points="180,242 64,376 296,376" fill="url(#treeTierGrad)" />

            {/* Subtle pine shadow folds */}
            <path d="M124,162 Q180,176 236,162" fill="none" stroke="#0E2E21" strokeWidth="2" opacity="0.45" />
            <path d="M102,232 Q180,248 258,232" fill="none" stroke="#0E2E21" strokeWidth="2" opacity="0.45" />
            <path d="M82,306 Q180,324 278,306" fill="none" stroke="#0E2E21" strokeWidth="2" opacity="0.45" />

            {/* Gold velvet ribbon garland */}
            {showGarland && (
              <g fill="none" stroke="#E0B34E" strokeWidth="2.5" strokeLinecap="round" opacity="0.88">
                <path d="M 140 152 Q 180 180 220 156" />
                <path d="M 116 218 Q 180 258 244 218" />
                <path d="M 94 290 Q 180 338 266 286" />
                <path d="M 76 352 Q 180 392 284 352" />
              </g>
            )}

            {/* Interactive lights */}
            {lightMode !== 'off' &&
              LIGHT_SPOTS.map(([lx, ly], idx) => {
                const color = activeLights.colors[idx % activeLights.colors.length];
                const animClass =
                  idx % 3 === 0 ? 'animate-bulb-a' : idx % 3 === 1 ? 'animate-bulb-b' : 'animate-bulb-c';
                return (
                  <g key={`l-${idx}`} transform={`translate(${lx}, ${ly})`}>
                    <circle
                      r="9"
                      fill={color}
                      opacity="0.28"
                      className="animate-bulb-halo"
                      style={{ animationDelay: `${(idx % 6) * 0.35}s`, transformOrigin: '0px 0px' }}
                    />
                    <circle
                      r="2.8"
                      fill={color}
                      className={animClass}
                      style={{ transformOrigin: '0px 0px' }}
                    />
                  </g>
                );
              })}

            {/* Clickable ornament slots */}
            {ORNAMENT_SLOTS.map((slot, idx) => {
              const placed = placedIds.includes(slot.id);
              const color = activePalette.swatches[idx % activePalette.swatches.length];
              return (
                <g
                  key={slot.id}
                  onClick={() => toggleOrnament(slot.id)}
                  role="button"
                  tabIndex={0}
                  aria-label={placed ? `Remove ornament ${slot.id}` : `Place ornament ${slot.id}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleOrnament(slot.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {/* Generous invisible hit area */}
                  <circle cx={slot.x} cy={slot.y} r="15" fill="transparent" />
                  {placed ? (
                    <g className="animate-ornament-drop" style={{ transformOrigin: `${slot.x}px ${slot.y}px` }}>
                      <rect
                        x={slot.x - 2.2}
                        y={slot.y - slot.size - 2}
                        width="4.4"
                        height="3.2"
                        rx="0.6"
                        fill="#E0B34E"
                      />
                      <circle cx={slot.x} cy={slot.y} r={slot.size} fill={color} />
                      <circle
                        cx={slot.x - slot.size * 0.32}
                        cy={slot.y - slot.size * 0.32}
                        r={slot.size * 0.28}
                        fill="rgba(255,255,255,0.48)"
                      />
                    </g>
                  ) : (
                    <circle
                      cx={slot.x}
                      cy={slot.y}
                      r={5}
                      fill="rgba(255,248,230,0.16)"
                      stroke="rgba(216,182,107,0.65)"
                      strokeDasharray="2 2"
                      strokeWidth="1.2"
                      className="hover:opacity-100 opacity-75 transition-opacity"
                    />
                  )}
                </g>
              );
            })}

            {/* Brass star topper */}
            {showTopper && (
              <g transform="translate(180, 66)">
                {lightMode !== 'off' && <circle r="28" fill="url(#topperGlow)" />}
                <path
                  d="M0 -18 L4.6 -6 L17 -5 L7.2 3.2 L10.5 16 L0 8.8 L-10.5 16 L-7.2 3.2 L-17 -5 L-4.6 -6 Z"
                  fill="#E8C775"
                  stroke="#9C7828"
                  strokeWidth="1"
                />
              </g>
            )}
          </svg>

          <p className="text-[11px] text-[#FFFDF8]/70 tracking-wide text-center mt-1">
            Tip: Click any dashed circle to hang a bauble, or click a bauble to remove it.
          </p>
        </div>

        {/* Styling Controls + Shop This Look */}
        <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            {/* Lighting Glow */}
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[#B8C4B8] font-medium mb-3">
                1. Lighting Glow
              </p>
              <div className="grid grid-cols-2 gap-2">
                {LIGHT_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setLightMode(opt.key)}
                    className={`px-3.5 py-2.5 text-xs font-medium border text-left transition-colors flex items-center justify-between cursor-pointer ${
                      lightMode === opt.key
                        ? 'bg-[#0F4C33] text-[#FFFDF8] border-[#E0B34E]'
                        : 'bg-[#0A291D] text-[#FBF7EE] border-[#215A42] hover:border-[#E0B34E]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {opt.colors.length > 0 && (
                      <span className="flex items-center gap-0.5 shrink-0 ml-2">
                        {opt.colors.slice(0, 3).map((c, idx) => (
                          <span
                            key={`${opt.key}-${idx}`}
                            className="w-2.5 h-2.5 rounded-full border border-black/10"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Ornament Palette */}
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[#B8C4B8] font-medium mb-3">
                2. Ornament Palette
              </p>
              <div className="grid grid-cols-2 gap-2">
                {PALETTES.map((pal) => (
                  <button
                    key={pal.key}
                    type="button"
                    onClick={() => setPaletteKey(pal.key)}
                    className={`px-3.5 py-2.5 text-xs font-medium border text-left transition-colors flex items-center justify-between cursor-pointer ${
                      paletteKey === pal.key
                        ? 'bg-[#0F4C33] text-[#FFFDF8] border-[#E0B34E]'
                        : 'bg-[#0A291D] text-[#FBF7EE] border-[#215A42] hover:border-[#E0B34E]'
                    }`}
                  >
                    <span className="truncate">{pal.label}</span>
                    <span className="flex items-center -space-x-1 shrink-0 ml-2">
                      {pal.swatches.map((s) => (
                        <span
                          key={s}
                          className="w-3.5 h-3.5 rounded-full border border-white"
                          style={{ backgroundColor: s }}
                        />
                      ))}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Finishing Touches */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowGarland((v) => !v)}
                className={`px-4 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                  showGarland
                    ? 'border-[#B88A2E] bg-[#1D4D39] text-[#F2CA68]'
                    : 'border-[#215A42] bg-[#113829] text-[#B8C4B8]'
                }`}
              >
                {showGarland ? 'Gold Garland: On' : 'Gold Garland: Off'}
              </button>
              <button
                type="button"
                onClick={() => setShowTopper((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                  showTopper
                    ? 'border-[#B88A2E] bg-[#1D4D39] text-[#F2CA68]'
                    : 'border-[#215A42] bg-[#113829] text-[#B8C4B8]'
                }`}
              >
                <Star className="w-3.5 h-3.5" fill={showTopper ? '#E0B34E' : 'none'} />
                <span>{showTopper ? 'Star Topper: On' : 'Star Topper: Off'}</span>
              </button>
            </div>
          </div>

          {/* Matching Catalogue Look */}
          {matchedLook.length > 0 && (
            <div className="pt-6 border-t border-[#215A42] space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-[0.14em] text-[#F49A93] font-medium">
                  Shop This Look
                </p>
                <span className="text-sm font-semibold text-[#F2CA68] tabular-nums">
                  {formatINR(lookTotal)}
                </span>
              </div>

              <div className="space-y-2.5">
                {matchedLook.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-2 bg-[#0A291D] border border-[#1E523C]"
                  >
                    <Link
                      to={`/product/${item.slug}`}
                      className="w-12 h-12 shrink-0 overflow-hidden bg-[#0D2E21]"
                    >
                      <ProductImage src={item.images[0]} alt={item.name} className="w-full h-full" />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.slug}`}
                        className="text-xs font-medium text-[#FBF7EE] hover:text-[#F2CA68] line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <p className="text-[11px] text-[#B8C4B8] tabular-nums">
                        {formatINR(item.discountPrice ?? item.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={item.stock === 0}
                      onClick={() => addToCart(item, 1, true)}
                      className="px-2.5 py-1.5 text-[11px] font-medium border border-[#E0B34E] text-[#F2CA68] hover:bg-[#0F4C33] hover:text-white transition-colors disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleAddCompleteLook}
                className="btn-festive w-full py-3 bg-[#B91C22] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#911318] transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add Complete Look to Bag · {formatINR(lookTotal)}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
