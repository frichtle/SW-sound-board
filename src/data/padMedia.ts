import blasterImg from '../assets/images/pad_blaster_1797088680143.jpg';
import lightsaberImg from '../assets/images/pad_lightsaber_1797088679229.jpg';
import starfightersImg from '../assets/images/pad_starfighters_1797088682902.jpg';

export interface PadPhotoSpec {
  src: string;
  objectPosition: string;
  scale?: string;
  filter?: string;
}

/**
 * Maps weapon and starship pads to curated crops & phosphor blade tints
 * of our bundled 1977 retro sci-fi cinematic stills.
 * Character and droid pads use bespoke full-color illustrated portraits in PadArtwork.
 */
export const PAD_PHOTO_MAP: Record<string, PadPhotoSpec> = {
  'saber-ignite': {
    src: lightsaberImg,
    objectPosition: '50% 38%',
    scale: 'scale-105',
  },
  'saber-swing': {
    src: lightsaberImg,
    objectPosition: '48% 22%',
    scale: 'scale-110',
    filter: 'hue-rotate(-70deg) saturate(1.15)',
  },
  'saber-clash': {
    src: lightsaberImg,
    objectPosition: '46% 32%',
    scale: 'scale-125',
    filter: 'hue-rotate(140deg) saturate(1.3) contrast(1.08)',
  },
  'saber-off': {
    src: lightsaberImg,
    objectPosition: '50% 62%',
    scale: 'scale-110',
    filter: 'hue-rotate(155deg) saturate(1.35) brightness(0.92)',
  },
  'blaster-pew': {
    src: blasterImg,
    objectPosition: '58% 48%',
    scale: 'scale-105',
  },
  'blaster-2': {
    src: blasterImg,
    objectPosition: '75% 42%',
    scale: 'scale-125',
    filter: 'contrast(1.12) saturate(1.2)',
  },
  turbolaser: {
    src: blasterImg,
    objectPosition: '68% 46%',
    scale: 'scale-115',
    filter: 'hue-rotate(115deg) saturate(1.35)',
  },
  'laser-cannon': {
    src: starfightersImg,
    objectPosition: '70% 48%',
    scale: 'scale-125',
    filter: 'contrast(1.1) saturate(1.2)',
  },
  'thermal-detonator': {
    src: blasterImg,
    objectPosition: '58% 44%',
    scale: 'scale-125',
    filter: 'hue-rotate(25deg) saturate(1.25) brightness(0.95)',
  },
  'seismic-charge-fx': {
    src: starfightersImg,
    objectPosition: '50% 50%',
    scale: 'scale-125',
    filter: 'hue-rotate(75deg) saturate(1.3) contrast(1.15)',
  },
  'xwing-flyby': {
    src: starfightersImg,
    objectPosition: '22% 50%',
    scale: 'scale-125',
  },
  'tie-fighter': {
    src: starfightersImg,
    objectPosition: '82% 48%',
    scale: 'scale-125',
  },
  'hyperdrive-jump': {
    src: starfightersImg,
    objectPosition: '45% 32%',
    scale: 'scale-110',
    filter: 'hue-rotate(35deg) contrast(1.15) brightness(1.06)',
  },
  'hyperdrive-fail': {
    src: starfightersImg,
    objectPosition: '28% 58%',
    scale: 'scale-115',
    filter: 'sepia(0.35) hue-rotate(-15deg) saturate(1.3)',
  },
  'venator-class': {
    src: starfightersImg,
    objectPosition: '52% 45%',
    scale: 'scale-105',
    filter: 'hue-rotate(-20deg) contrast(1.08)',
  },
};
