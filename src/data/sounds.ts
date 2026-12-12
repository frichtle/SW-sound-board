export type SoundCategory = 'weapons' | 'starships' | 'droids' | 'characters';

export type PhosphorColor = 'cyan' | 'emerald' | 'crimson' | 'amber';

export type BuiltInSoundId =
  | 'saber-ignite'
  | 'saber-swing'
  | 'saber-clash'
  | 'saber-off'
  | 'blaster-pew'
  | 'turbolaser'
  | 'thermal-detonator'
  | 'xwing-flyby'
  | 'tie-fighter'
  | 'hyperdrive-jump'
  | 'hyperdrive-fail'
  | 'r2d2-happy'
  | 'r2d2-scream'
  | 'c3po-chatter'
  | 'vader-breath'
  | 'chewbacca-roar';

export type PadIconId =
  | BuiltInSoundId
  | 'imperial-siren'
  | 'imperial-march'
  | 'cantina-band'
  | 'family-guy-sw'
  | 'battle-droid'
  | 'venator-cruiser'
  | 'custom-sound';

export interface SoundPadItem {
  id: string;
  title: string;
  subtitle: string;
  category: SoundCategory;
  color: PhosphorColor;
  hotkey?: string;
  durationMs: number;
  icon: PadIconId;
  mediaPath: string;
  fallbackSynthId?: BuiltInSoundId;
  isCustom?: boolean;
}

export const CATEGORY_LABELS: Record<'all' | SoundCategory, string> = {
  all: 'All Sounds',
  weapons: 'Weapons',
  starships: 'Starships',
  droids: 'Droids',
  characters: 'Characters',
};

export const PHOSPHOR_HEX: Record<PhosphorColor, string> = {
  cyan: '#38BDF8',
  emerald: '#22C55E',
  crimson: '#EF4444',
  amber: '#F59E0B',
};

export const SOUND_PADS: SoundPadItem[] = [
  {
    id: 'saber-ignite',
    title: 'Lightsaber On',
    subtitle: 'Classic plasma ignition',
    category: 'weapons',
    color: 'cyan',
    hotkey: '1',
    durationMs: 2200,
    icon: 'saber-ignite',
    mediaPath: '/media/sounds/lightsaber_02.mp3',
    fallbackSynthId: 'saber-ignite',
  },
  {
    id: 'saber-swing',
    title: 'Lightsaber Hum',
    subtitle: 'Glowing plasma blade hum',
    category: 'weapons',
    color: 'emerald',
    hotkey: '2',
    durationMs: 2400,
    icon: 'saber-swing',
    mediaPath: '/media/sounds/lightsaber-hummm.mp3',
    fallbackSynthId: 'saber-swing',
  },
  {
    id: 'saber-clash',
    title: 'Lightsaber Clash',
    subtitle: 'Electric blade duel impact',
    category: 'weapons',
    color: 'amber',
    hotkey: '3',
    durationMs: 1400,
    icon: 'saber-clash',
    mediaPath: '/media/sounds/lightsaber-clash-04.mp3',
    fallbackSynthId: 'saber-clash',
  },
  {
    id: 'saber-off',
    title: 'Lightsaber Off',
    subtitle: 'Plasma blade retract',
    category: 'weapons',
    color: 'crimson',
    hotkey: '4',
    durationMs: 1100,
    icon: 'saber-off',
    mediaPath: '/media/sounds/lightsaber-off.mp3',
    fallbackSynthId: 'saber-off',
  },
  {
    id: 'vader-breath',
    title: 'Darth Vader',
    subtitle: 'Iconic mechanical breath',
    category: 'characters',
    color: 'crimson',
    hotkey: '5',
    durationMs: 3600,
    icon: 'vader-breath',
    mediaPath: '/media/sounds/swvader02.mp3',
    fallbackSynthId: 'vader-breath',
  },
  {
    id: 'chewbacca-roar',
    title: 'Chewbacca Roar',
    subtitle: 'Mighty Wookiee growl',
    category: 'characters',
    color: 'amber',
    hotkey: '6',
    durationMs: 2100,
    icon: 'chewbacca-roar',
    mediaPath: '/media/sounds/chewy_roar.mp3',
    fallbackSynthId: 'chewbacca-roar',
  },
  {
    id: 'blaster-pew',
    title: 'Laser Blaster',
    subtitle: 'Classic rebel pew-pew',
    category: 'weapons',
    color: 'crimson',
    hotkey: '7',
    durationMs: 700,
    icon: 'blaster-pew',
    mediaPath: '/media/sounds/star-wars-blaster-sound-0-5.mp3',
    fallbackSynthId: 'blaster-pew',
  },
  {
    id: 'turbolaser',
    title: 'Heavy Cannon',
    subtitle: 'Starship turbolaser blast',
    category: 'weapons',
    color: 'emerald',
    hotkey: '8',
    durationMs: 1300,
    icon: 'turbolaser',
    mediaPath: '/media/sounds/turbolaser.mp3',
    fallbackSynthId: 'turbolaser',
  },
  {
    id: 'xwing-flyby',
    title: 'X-Wing Flyby',
    subtitle: 'Rebel starfighter pass',
    category: 'starships',
    color: 'cyan',
    hotkey: 'Q',
    durationMs: 2400,
    icon: 'xwing-flyby',
    mediaPath: '/media/sounds/xwing.mp3',
    fallbackSynthId: 'xwing-flyby',
  },
  {
    id: 'tie-fighter',
    title: 'TIE Fighter',
    subtitle: 'Twin-ion engine scream',
    category: 'starships',
    color: 'emerald',
    hotkey: 'W',
    durationMs: 2300,
    icon: 'tie-fighter',
    mediaPath: '/media/sounds/tie-fighter.mp3',
    fallbackSynthId: 'tie-fighter',
  },
  {
    id: 'hyperdrive-jump',
    title: 'Lightspeed Jump',
    subtitle: 'Millennium Falcon warp',
    category: 'starships',
    color: 'cyan',
    hotkey: 'E',
    durationMs: 2600,
    icon: 'hyperdrive-jump',
    mediaPath: '/media/sounds/millennium-falcon-hyperdrive-effect-1.mp3',
    fallbackSynthId: 'hyperdrive-jump',
  },
  {
    id: 'hyperdrive-fail',
    title: 'Hyperdrive Fail',
    subtitle: 'Falcon engine sputter',
    category: 'starships',
    color: 'amber',
    hotkey: 'R',
    durationMs: 2300,
    icon: 'hyperdrive-fail',
    mediaPath: '/media/sounds/hyperdrive-trouble.mp3',
    fallbackSynthId: 'hyperdrive-fail',
  },
  {
    id: 'r2d2-happy',
    title: 'R2-D2 Beeps',
    subtitle: 'Classic astromech chirps',
    category: 'droids',
    color: 'cyan',
    hotkey: 'A',
    durationMs: 1800,
    icon: 'r2d2-happy',
    mediaPath: '/media/sounds/r2d2-classic-sound.mp3',
    fallbackSynthId: 'r2d2-happy',
  },
  {
    id: 'r2d2-scream',
    title: 'R2-D2 Scream',
    subtitle: 'Startled droid whistle',
    category: 'droids',
    color: 'cyan',
    hotkey: 'S',
    durationMs: 1900,
    icon: 'r2d2-scream',
    mediaPath: '/media/sounds/r2d2_scream_converted.mp3',
    fallbackSynthId: 'r2d2-scream',
  },
  {
    id: 'c3po-chatter',
    title: 'C-3PO Droid',
    subtitle: 'Protocol droid reaction',
    category: 'droids',
    color: 'amber',
    hotkey: 'D',
    durationMs: 1900,
    icon: 'c3po-chatter',
    mediaPath: '/media/sounds/r2d2-c3po.mp3',
    fallbackSynthId: 'c3po-chatter',
  },
  {
    id: 'thermal-detonator',
    title: 'Seismic Charge',
    subtitle: 'Vacuum drop & bass wave',
    category: 'weapons',
    color: 'amber',
    hotkey: 'F',
    durationMs: 2800,
    icon: 'thermal-detonator',
    mediaPath: '/media/sounds/star-wars-seismic-charge.mp3',
    fallbackSynthId: 'thermal-detonator',
  },
  {
    id: 'star-wars-siren',
    title: 'Star Wars Siren',
    subtitle: 'Imperial red alert alarm',
    category: 'starships',
    color: 'crimson',
    hotkey: 'Z',
    durationMs: 3200,
    icon: 'imperial-siren',
    mediaPath: '/media/sounds/imperial-alert.mp3',
  },
  {
    id: 'imperial-march',
    title: 'Imperial March',
    subtitle: 'Darth Vader theme',
    category: 'characters',
    color: 'crimson',
    hotkey: 'X',
    durationMs: 9000,
    icon: 'imperial-march',
    mediaPath: '/media/sounds/imperial_march.mp3',
  },
  {
    id: 'cantina-band',
    title: 'Cantina Band',
    subtitle: 'Mos Eisley space jazz',
    category: 'characters',
    color: 'amber',
    hotkey: 'C',
    durationMs: 10000,
    icon: 'cantina-band',
    mediaPath: '/media/sounds/cantina-band.mp3',
  },
  {
    id: 'family-guy-sw',
    title: 'Family Guy SW',
    subtitle: 'Star Wars parody clip',
    category: 'characters',
    color: 'amber',
    hotkey: 'V',
    durationMs: 4500,
    icon: 'family-guy-sw',
    mediaPath: '/media/sounds/petergriffinstarwars.mp3',
  },
  {
    id: 'laser-cannon',
    title: 'Laser Cannon',
    subtitle: 'Heavy starfighter fire',
    category: 'weapons',
    color: 'emerald',
    hotkey: 'B',
    durationMs: 1600,
    icon: 'turbolaser',
    mediaPath: '/media/sounds/star-wars-blaster-soundboard-realm-of-darkness.mp3',
    fallbackSynthId: 'turbolaser',
  },
  {
    id: 'seismic-charge-fx',
    title: 'Seismic Charge FX',
    subtitle: 'Deep asteroid shockwave',
    category: 'weapons',
    color: 'cyan',
    hotkey: 'N',
    durationMs: 3500,
    icon: 'thermal-detonator',
    mediaPath: '/media/sounds/star-wars-seismic-charge-sound-effect-1.mp3',
    fallbackSynthId: 'thermal-detonator',
  },
  {
    id: 'roger-roger',
    title: 'Roger Roger',
    subtitle: 'B1 Battle Droid reply',
    category: 'droids',
    color: 'amber',
    hotkey: 'T',
    durationMs: 1400,
    icon: 'battle-droid',
    mediaPath: '/media/sounds/star-wars-b1-battle-droid_kampfdroide-roger-roger-sound.mp3',
    fallbackSynthId: 'c3po-chatter',
  },
  {
    id: 'blaster-2',
    title: 'Blaster 2',
    subtitle: 'Alternate laser shot',
    category: 'weapons',
    color: 'crimson',
    hotkey: 'Y',
    durationMs: 800,
    icon: 'blaster-pew',
    mediaPath: '/media/sounds/star-wars-blaster-sound-1.mp3',
    fallbackSynthId: 'blaster-pew',
  },
  {
    id: 'venator-class',
    title: 'Venator Cruiser',
    subtitle: 'Republic star destroyer',
    category: 'starships',
    color: 'cyan',
    hotkey: 'U',
    durationMs: 4200,
    icon: 'venator-cruiser',
    mediaPath: '/media/sounds/venator-class.mp3',
    fallbackSynthId: 'xwing-flyby',
  },
  {
    id: 'lego-r2d2',
    title: 'LEGO R2-D2',
    subtitle: 'Droid power-up beep',
    category: 'droids',
    color: 'cyan',
    hotkey: 'G',
    durationMs: 1400,
    icon: 'r2d2-happy',
    mediaPath: '/media/sounds/lego-star-wars-r2-d2-activate-sound.mp3',
    fallbackSynthId: 'r2d2-happy',
  },
  {
    id: 'chewie-roar-2',
    title: 'Chewie Roar 2',
    subtitle: 'Loud Wookiee battle cry',
    category: 'characters',
    color: 'amber',
    hotkey: 'H',
    durationMs: 2200,
    icon: 'chewbacca-roar',
    mediaPath: '/media/sounds/roar-chewie.mp3',
    fallbackSynthId: 'chewbacca-roar',
  },
];
