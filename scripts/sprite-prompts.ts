/**
 * Prompt definitions for `npm run gen:sprites`.
 *
 * The style prefix locks visual consistency across all sprites so they read
 * as one cohesive set when placed beside the existing Korean illustration
 * backgrounds (bg_classroom, bg_living_room, etc.).
 *
 * To regenerate a sprite: delete `public/sprites/<name>.png` and re-run.
 */

export const STYLE_PREFIX = [
  'Flat 2D illustration, Korean educational game art style.',
  'Soft pastel colors, clean cartoon outlines (medium thickness).',
  'Transparent background, isolated subject centered in frame, no scenery.',
  'No text, no watermark, no caption, no signature.',
  'Even soft lighting, no harsh shadows on the ground.',
].join(' ');

export interface SpritePrompt {
  /** Becomes the filename under `public/sprites/<name>.png` */
  name: string;
  /** Subject-specific prompt (style prefix is prepended automatically) */
  prompt: string;
  /** "1024x1024" | "1024x1536" | "1536x1024" */
  size?: '1024x1024' | '1024x1536' | '1536x1024';
}

export const SPRITES: SpritePrompt[] = [
  // ── Chapter 1 — Emergency kit ──────────────────────────────────────────────
  {
    name: 'bag_open',
    prompt: 'An open backpack viewed from above and slightly tilted forward, showing a deep dark interior cavity. Yellow exterior, dark navy interior. Empty inside, ready to receive items. Top-down 3/4 perspective.',
  },
  {
    name: 'bag_dust_puff',
    prompt: 'A small soft puff of light dust or air, expanding circular cloud shape, off-white and pale yellow tones, semi-translucent edges. Small impact effect.',
    size: '1024x1024',
  },
  {
    name: 'bag_zipper_pull',
    prompt: 'A simple metallic zipper pull tab, gold-yellow color, small leather strap attached, side view. No background.',
  },

  // ── Chapter 2 — Walking student / flood failure ───────────────────────────
  {
    name: 'walker_student',
    prompt: 'A middle-school Korean student walking from the side, wearing a yellow rain poncho with hood up, holding a small school bag. Cute simplified cartoon style, full body, walking pose with one leg forward. Facing right.',
    size: '1024x1536',
  },
  {
    name: 'flood_burst',
    prompt: 'A radial burst of brown muddy floodwater splashing upward, center-bottom origin, droplets and mud chunks spraying outward in all directions. Dynamic action effect.',
  },
  {
    name: 'flood_ripple',
    prompt: 'A single concentric ripple ring on water surface, top-down view, light blue translucent, thin outline, no fill in center. Simple flat shape.',
  },

  // ── Chapter 3 — Car interior + driver ─────────────────────────────────────
  {
    name: 'car_interior_cutaway',
    prompt: 'Side-view educational diagram of a small sedan car interior, cutaway style. Visible elements: closed driver door on the LEFT (with door handle), dashboard, steering wheel, EMPTY driver seat (NO person, NO mannequin, NO figure), empty rear seat behind. Outline/line-art only, no gradient or background fill, no shadow under the car. Simple flat colors for body. Suitable for placing a separate character sprite into the empty seat.',
    size: '1536x1024',
  },
  {
    name: 'driver_sitting_calm',
    prompt: 'A Korean adult sitting in a car driver seat, side view, hands on steering wheel, calm neutral expression. Visible from waist up. Cartoon style, simplified.',
    size: '1024x1536',
  },
  {
    name: 'driver_panic_arms_up',
    prompt: 'The same Korean adult in a car driver seat, side view, both arms raised in panic, mouth open shouting, eyes wide, alarmed expression. Visible from waist up. Cartoon style, simplified.',
    size: '1024x1536',
  },
  {
    name: 'driver_arm_knocking',
    prompt: 'A single human forearm and fist, side view, fist clenched, arm extended forward as if pounding on a door. Korean cartoon skin tone, sleeve of casual shirt visible at the elbow. Pivot point at the right edge (shoulder side).',
  },
  {
    name: 'water_surface',
    prompt: 'A wide horizontal water surface band with subtle wave patterns on top, light blue with slightly darker depth gradient. Tileable horizontally. Simple flat illustration.',
    size: '1536x1024',
  },
  {
    name: 'knock_impact_burst',
    prompt: 'Comic-book style "BAM" impact effect: only short straight radiating lines emanating from a central empty point. NO flowers, NO smoke clouds, NO decorative shapes — just 6-8 short solid lines pointing outward from one focal point, like a starburst made of dashes. Yellow color. Pure line work on transparent background.',
  },

  // ── Chapter 6 — Aftermath checklist actions ───────────────────────────────
  {
    name: 'home_breaker_box',
    prompt: 'A wall-mounted electrical circuit breaker box, viewed from front, panel door closed showing a rectangular gray plastic cover with the word obscured. Korean apartment style. Korean text NOT shown. Cute cartoon style.',
  },
  {
    name: 'home_gas_valve',
    prompt: 'A yellow gas pipe valve with a red handle, side view, simple cartoon style. The valve handle is positioned vertically (closed). Pipe extends from both sides. Just the valve, no wall.',
  },
  {
    name: 'home_faucet',
    prompt: 'A bathroom or kitchen faucet with a single lever handle, viewed from front. Polished chrome silver. A drop of water hangs from the spout. Simple cartoon illustration.',
  },
  {
    name: 'home_window_vent',
    prompt: 'A square apartment window viewed from inside, white frame, two glass panels. The right panel is slid open showing fresh blue sky outside. Simple cartoon style.',
  },

  // ── Chapter 5 — Landslide signs (8 effects) ───────────────────────────────
  {
    name: 'fx_ground_crack',
    prompt: 'ONLY a single horizontal zigzag crack line on a fully transparent background — like a calligraphy lightning-bolt stroke. The line is dark brown/black with thin irregular brown earth highlights along the immediate edges of the crack (within 4-6 pixels of the line). ABSOLUTELY NO rectangular ground tile, NO box, NO border, NO solid earth fill, NO background fill of any kind. The image must be 90% transparent — only the thin crack stroke is drawn. Imagine a single ink-brush stroke of a jagged horizontal lightning bolt, ~3-5 zigzag turns, on otherwise empty transparent canvas.',
    size: '1536x1024',
  },
  {
    name: 'fx_mud_geyser',
    prompt: 'A vertical geyser of brown muddy water erupting upward from the ground, splashing droplets, dynamic motion. Brown earth tones with water highlights.',
    size: '1024x1536',
  },
  {
    name: 'fx_tree_tilted',
    prompt: 'A single pine tree leaning sideways at about 25 degrees angle, exposed roots partially lifted from soil at the base, brown trunk, green needles. Side view, full tree.',
    size: '1024x1536',
  },
  {
    name: 'fx_dry_spring',
    prompt: 'A small empty spring or stream basin with cracked dry earth bottom, no water, surrounded by a few rocks. Top-down 3/4 view. Yellowish-brown cracked clay texture.',
  },
    {
    name: 'fx_shockwave_ring',
    prompt: 'A single hollow circular ring shape, like a donut or halo viewed from above. Thick red-orange ring outline. The CENTER MUST BE COMPLETELY EMPTY and transparent — NO fill, NO inner color, NO inner disc, NO shading inside the ring. Only the ring itself is drawn. Perfectly circular, like a tire seen from above with nothing in the middle.',
  },
  {
    name: 'fx_heavy_rainfall',
    prompt: 'A dense pattern of diagonal rain streaks falling, light blue color on transparent background, parallel slanted lines varying in length, no clouds.',
    size: '1024x1536',
  },
  {
    name: 'fx_fog_cloud',
    prompt: 'A soft white fog or mist cloud, translucent edges, irregular puffy shape, no defined outline. Subtle volumetric look.',
  },
  {
    name: 'fx_creek_wave',
    prompt: 'A small horizontal stream of clear blue water flowing left to right, top-down view, gentle wave ripples on surface, slightly meandering line. Light cheerful blue.',
    size: '1536x1024',
  },
];

/** Convert a prompt definition to the full prompt string sent to the model. */
export function buildFullPrompt(p: SpritePrompt): string {
  return `${STYLE_PREFIX}\n\nSubject: ${p.prompt}`;
}
