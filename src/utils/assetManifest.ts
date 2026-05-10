export interface ImageAsset { key: string; path: string; }
export interface AudioAsset { key: string; path: string; }

const IMG = (file: string) => `images/${file}`;
const SPR = (file: string) => `sprites/${file}`;
const BGM = (file: string) => `audio/bgm/${file}`;
const SFX = (file: string) => `audio/sfx/${file}`;

/**
 * AI-generated sprites (see scripts/generate-sprites.ts).
 * Listed separately because they may not exist yet — PreloadScene loads
 * them with HEAD checks and missing ones are silently skipped, so the game
 * runs at any stage of sprite generation.
 */
export const SPRITES: ImageAsset[] = [
  // Ch1
  { key: 'spr_bag_open', path: SPR('bag_open.png') },
  { key: 'spr_bag_dust_puff', path: SPR('bag_dust_puff.png') },
  { key: 'spr_bag_zipper_pull', path: SPR('bag_zipper_pull.png') },
  // Ch2
  { key: 'spr_walker_student', path: SPR('walker_student.png') },
  { key: 'spr_flood_burst', path: SPR('flood_burst.png') },
  { key: 'spr_flood_ripple', path: SPR('flood_ripple.png') },
  // Ch3
  { key: 'spr_car_interior_cutaway', path: SPR('car_interior_cutaway.png') },
  { key: 'spr_driver_sitting_calm', path: SPR('driver_sitting_calm.png') },
  { key: 'spr_driver_panic_arms_up', path: SPR('driver_panic_arms_up.png') },
  { key: 'spr_driver_arm_knocking', path: SPR('driver_arm_knocking.png') },
  { key: 'spr_water_surface', path: SPR('water_surface.png') },
  { key: 'spr_knock_impact_burst', path: SPR('knock_impact_burst.png') },
  // Ch6
  { key: 'spr_home_breaker_box', path: SPR('home_breaker_box.png') },
  { key: 'spr_home_gas_valve', path: SPR('home_gas_valve.png') },
  { key: 'spr_home_faucet', path: SPR('home_faucet.png') },
  { key: 'spr_home_window_vent', path: SPR('home_window_vent.png') },
  // Ch5
  { key: 'spr_fx_ground_crack', path: SPR('fx_ground_crack.png') },
  { key: 'spr_fx_mud_geyser', path: SPR('fx_mud_geyser.png') },
  { key: 'spr_fx_tree_tilted', path: SPR('fx_tree_tilted.png') },
  { key: 'spr_fx_dry_spring', path: SPR('fx_dry_spring.png') },
  { key: 'spr_fx_shockwave_ring', path: SPR('fx_shockwave_ring.png') },
  { key: 'spr_fx_heavy_rainfall', path: SPR('fx_heavy_rainfall.png') },
  { key: 'spr_fx_fog_cloud', path: SPR('fx_fog_cloud.png') },
  { key: 'spr_fx_creek_wave', path: SPR('fx_creek_wave.png') },
];

export const IMAGES: ImageAsset[] = [
  { key: 'bg_balcony_rain', path: IMG('bg_balcony_rain.png') },
  { key: 'bg_classroom', path: IMG('bg_classroom.png') },
  { key: 'bg_flooded_street', path: IMG('bg_flooded_street.png') },
  { key: 'bg_flooded_underpass', path: IMG('bg_flooded_underpass.png') },
  { key: 'bg_hallway', path: IMG('bg_hallway.png') },
  { key: 'bg_hallway_empty', path: IMG('bg_hallway_empty.png') },
  { key: 'bg_living_room', path: IMG('bg_living_room.png') },
  { key: 'bg_school_exterior_rain', path: IMG('bg_school_exterior_rain.png') },
  { key: 'bg_town_map', path: IMG('bg_town_map.png') },

  { key: 'char_firefighter_01', path: IMG('char_firefighter_01.png') },
  { key: 'char_firefighter_02', path: IMG('char_firefighter_02.png') },
  { key: 'char_npc_thinking', path: IMG('char_npc_thinking.png') },
  { key: 'char_student_happy', path: IMG('char_student_happy.png') },
  { key: 'char_student_normal', path: IMG('char_student_normal.png') },
  { key: 'char_student_phone', path: IMG('char_student_phone.png') },
  { key: 'char_student_surprised', path: IMG('char_student_surprised.png') },
  { key: 'char_student_worried', path: IMG('char_student_worried.png') },

  { key: 'char_umbrella_happy', path: IMG('char_umbrella_happy.png') },
  { key: 'char_umbrella_normal', path: IMG('char_umbrella_normal.png') },
  { key: 'char_umbrella_pointing', path: IMG('char_umbrella_pointing.png') },
  { key: 'char_umbrella_relieved', path: IMG('char_umbrella_relieved.png') },
  { key: 'char_umbrella_sad', path: IMG('char_umbrella_sad.png') },

  { key: 'item_book', path: IMG('item_book.png') },
  { key: 'item_energy_bar', path: IMG('item_energy_bar.png') },
  { key: 'item_flashlight_off', path: IMG('item_flashlight_off.png') },
  { key: 'item_flashlight_on', path: IMG('item_flashlight_on.png') },
  { key: 'item_food_voucher', path: IMG('item_food_voucher.png') },
  { key: 'item_game_console', path: IMG('item_game_console.png') },
  { key: 'item_hair_dryer', path: IMG('item_hair_dryer.png') },
  { key: 'item_powerbank_horizontal', path: IMG('item_powerbank_horizontal.png') },
  { key: 'item_powerbank_vertical', path: IMG('item_powerbank_vertical.png') },
  { key: 'item_scissors', path: IMG('item_scissors.png') },
  { key: 'item_spray_bottle', path: IMG('item_spray_bottle.png') },
  { key: 'item_water_bottle_empty', path: IMG('item_water_bottle_empty.png') },
  { key: 'item_water_bottle_full', path: IMG('item_water_bottle_full.png') },
  { key: 'item_whistle', path: IMG('item_whistle.png') },
  { key: 'item_ziplock_documents', path: IMG('item_ziplock_documents.png') },
  { key: 'item_ziplock_yellow', path: IMG('item_ziplock_yellow.png') },

  { key: 'scene_flash_flood', path: IMG('scene_flash_flood.png') },
  { key: 'scene_flooded_building', path: IMG('scene_flooded_building.png') },
  { key: 'scene_flooded_manhole', path: IMG('scene_flooded_manhole.png') },
  { key: 'scene_flooded_underpass_car', path: IMG('scene_flooded_underpass_car.png') },
  { key: 'scene_landslide', path: IMG('scene_landslide.png') },

  { key: 'ui_buttons', path: IMG('ui_buttons.png') },
  { key: 'ui_icons', path: IMG('ui_icons.png') },
  { key: 'ui_progress_bar', path: IMG('ui_progress_bar.png') },
  { key: 'ui_speech_bubble', path: IMG('ui_speech_bubble.png') },
  { key: 'ui_star', path: IMG('ui_star.png') },
];

export const AUDIO_BGM: AudioAsset[] = [
  { key: 'bgm_chapter', path: BGM('bgm_chapter.wav') },
  { key: 'bgm_crisis', path: BGM('bgm_crisis.wav') },
  { key: 'bgm_ending', path: BGM('bgm_ending.wav') },
  { key: 'bgm_menu', path: BGM('bgm_menu.wav') },
];

export const AUDIO_SFX: AudioAsset[] = [
  { key: 'sfx_card_get', path: SFX('sfx_card_get.mp3') },
  { key: 'sfx_chapter_clear', path: SFX('sfx_chapter_clear.mp3') },
  { key: 'sfx_click', path: SFX('sfx_click.mp3') },
  { key: 'sfx_correct', path: SFX('sfx_correct.mp3') },
  { key: 'sfx_notification', path: SFX('sfx_notification.mp3') },
  { key: 'sfx_rain_heavy', path: SFX('sfx_rain_heavy.mp3') },
  { key: 'sfx_rain_light', path: SFX('sfx_rain_light.mp3') },
  { key: 'sfx_select', path: SFX('sfx_select.mp3') },
  { key: 'sfx_siren', path: SFX('sfx_siren.mp3') },
  { key: 'sfx_thunder', path: SFX('sfx_thunder.mp3') },
  { key: 'sfx_water_rising', path: SFX('sfx_water_rising.mp3') },
  { key: 'sfx_wrong', path: SFX('sfx_wrong.mp3') },
];
