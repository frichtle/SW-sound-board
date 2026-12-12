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
  | 'venator-cruiser';

export interface SoundPadItem {
  id: string;
  title: string;
  subtitle: string;
  category: SoundCategory;
  color: PhosphorColor;
  hotkey: string;
  durationMs: number;
  icon: PadIconId;
  audioFile: string;
  fallbackSynthId?: BuiltInSoundId;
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
    audioFile: 'sounds/saber-ignite.mp3',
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
    audioFile: 'sounds/saber-swing.mp3',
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
    audioFile: 'sounds/saber-clash.mp3',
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
    audioFile: 'sounds/saber-off.mp3',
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
    audioFile: 'sounds/vader-breath.mp3',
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
    audioFile: 'sounds/chewbacca-roar.mp3',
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
    audioFile: 'sounds/blaster-pew.mp3',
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
    audioFile: 'sounds/turbolaser.mp3',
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
    audioFile: 'sounds/xwing-flyby.mp3',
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
    audioFile: 'sounds/tie-fighter.mp3',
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
    audioFile: 'sounds/hyperdrive-jump.mp3',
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
    audioFile: 'sounds/hyperdrive-fail.mp3',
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
    audioFile: 'sounds/r2d2-happy.mp3',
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
    audioFile: 'sounds/r2d2-scream.mp3',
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
    audioFile: 'sounds/c3po-chatter.mp3',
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
    audioFile: 'sounds/thermal-detonator.mp3',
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
    audioFile: 'sounds/star-wars-siren.mp3',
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
    audioFile: 'sounds/imperial-march.mp3',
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
    audioFile: 'sounds/cantina-band.mp3',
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
    audioFile: 'sounds/family-guy-sw.mp3',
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
    audioFile: 'sounds/laser-cannon.mp3',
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
    audioFile: 'sounds/seismic-charge-fx.mp3',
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
    audioFile: 'sounds/roger-roger.mp3',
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
    audioFile: 'sounds/blaster-2.mp3',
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
    audioFile: 'sounds/venator-class.mp3',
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
    audioFile: 'sounds/lego-r2d2.mp3',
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
    audioFile: 'sounds/chewie-roar-2.mp3',
    fallbackSynthId: 'chewbacca-roar',
  },
];
