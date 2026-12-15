// CineVault Studio - Automated Telecine Color Grade & 3D LUT Generator (.cube)
import { Router, Request, Response } from 'express';

const router = Router();

interface StockProfile {
  title: string;
  gamma: string;
  contrast: number;
  saturation: number;
  warmth: number;
  sepia: number;
  color_temp: string;
  grain: string;
}

const STOCK_PROFILES: Record<string, StockProfile> = {
  '1960s Technicolor 35mm': {
    title: 'CineVault Technicolor 3-Strip 1965',
    gamma: '2.2 Film',
    contrast: 1.18,
    saturation: 1.38,
    warmth: 0.04,
    sepia: 0,
    color_temp: '5600K Warm Daylight',
    grain: 'Medium Silver Grain'
  },
  technicolor: {
    title: 'CineVault Technicolor 3-Strip 1935',
    gamma: '2.2 Film',
    contrast: 1.2,
    saturation: 1.42,
    warmth: 0.04,
    sepia: 0,
    color_temp: '5600K Warm Daylight',
    grain: 'Medium Silver Grain'
  },
  '1970s Kodachrome 64': {
    title: 'CineVault Kodachrome 64 Archival',
    gamma: '2.4 Broadcast',
    contrast: 1.16,
    saturation: 1.28,
    warmth: 0.07,
    sepia: 0.1,
    color_temp: '5200K Vintage Gold',
    grain: 'Fine Micro Grain'
  },
  kodachrome: {
    title: 'CineVault Kodachrome 64 Archival',
    gamma: '2.4 Broadcast',
    contrast: 1.16,
    saturation: 1.28,
    warmth: 0.07,
    sepia: 0.1,
    color_temp: '5200K Vintage Gold',
    grain: 'Fine Micro Grain'
  },
  '1930s B&W Silver Halide': {
    title: 'CineVault Monochrome Silver Halide 1935',
    gamma: '2.6 High Contrast Monochrome',
    contrast: 1.32,
    saturation: 0.0,
    warmth: 0,
    sepia: 0,
    color_temp: '6500K Neutral Black & White',
    grain: 'Heavy 35mm Nitrate Grain'
  },
  trix: {
    title: 'CineVault 16mm Tri-X B&W 1954',
    gamma: '2.5 High Contrast Monochrome',
    contrast: 1.3,
    saturation: 0.0,
    warmth: 0,
    sepia: 0,
    color_temp: '6500K Neutral Monochrome',
    grain: 'Classic Tri-X Grain'
  },
  sepia: {
    title: 'CineVault Sepia Nitrate 1920s',
    gamma: '2.3 Nitrate',
    contrast: 1.15,
    saturation: 0.15,
    warmth: 0.12,
    sepia: 0.78,
    color_temp: '4200K Aged Nitrate',
    grain: 'Silent Era Nitrate Grain'
  },
  fuji: {
    title: 'CineVault Fuji Eterna 500T 1990s',
    gamma: '2.2 Tungsten',
    contrast: 1.1,
    saturation: 1.14,
    warmth: -0.05,
    sepia: 0,
    color_temp: '3200K Tungsten Highlight Roll-off',
    grain: 'Subtle Cinema Stock'
  },
  '1980s VHS Telecine': {
    title: 'CineVault Analog VHS Master 1984',
    gamma: '2.0 NTSC',
    contrast: 1.06,
    saturation: 0.88,
    warmth: 0.02,
    sepia: 0.05,
    color_temp: '6000K Analog Scan',
    grain: 'Video Tape Signal Noise'
  }
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function gradeRgb(rIn: number, gIn: number, bIn: number, profile: StockProfile): [number, number, number] {
  // Rec. 709 luminance desaturation + saturation interpolation
  const luma = 0.2126 * rIn + 0.7152 * gIn + 0.0722 * bIn;
  let r = luma + (rIn - luma) * profile.saturation;
  let g = luma + (gIn - luma) * profile.saturation;
  let b = luma + (bIn - luma) * profile.saturation;

  // Contrast pivot around 0.5
  r = (r - 0.5) * profile.contrast + 0.5;
  g = (g - 0.5) * profile.contrast + 0.5;
  b = (b - 0.5) * profile.contrast + 0.5;

  // Warmth / Tungsten shift
  r += profile.warmth;
  b -= profile.warmth;

  // Sepia matrix blend if applicable
  if (profile.sepia > 0) {
    const sr = clamp01(r * 0.393 + g * 0.769 + b * 0.189);
    const sg = clamp01(r * 0.349 + g * 0.686 + b * 0.168);
    const sb = clamp01(r * 0.272 + g * 0.534 + b * 0.131);
    r = r * (1 - profile.sepia) + sr * profile.sepia;
    g = g * (1 - profile.sepia) + sg * profile.sepia;
    b = b * (1 - profile.sepia) + sb * profile.sepia;
  }

  return [clamp01(r), clamp01(g), clamp01(b)];
}

export function buildCubeLutData(filmStock: string, size: number = 17): {
  profile: StockProfile;
  size: number;
  cubeText: string;
  values: number[];
} {
  const profile = STOCK_PROFILES[filmStock] || STOCK_PROFILES['1960s Technicolor 35mm'];
  let cube = `# CineVault Studio Automated Telecine Color Grade 3D LUT\n`;
  cube += `# Profile: ${profile.title}\n`;
  cube += `# Stock: ${filmStock}\n`;
  cube += `TITLE "${profile.title}"\n`;
  cube += `LUT_3D_SIZE ${size}\n\n`;

  const values: number[] = [];
  // Standard .cube order: B outer, G middle, R inner (or R,G,B consistently for WebGL2 3D texture)
  for (let b = 0; b < size; b++) {
    for (let g = 0; g < size; g++) {
      for (let r = 0; r < size; r++) {
        const rIn = r / (size - 1);
        const gIn = g / (size - 1);
        const bIn = b / (size - 1);
        const [rOut, gOut, bOut] = gradeRgb(rIn, gIn, bIn, profile);
        cube += `${rOut.toFixed(6)} ${gOut.toFixed(6)} ${bOut.toFixed(6)}\n`;
        values.push(rOut, gOut, bOut);
      }
    }
  }

  return { profile, size, cubeText: cube, values };
}

function handleLutRequest(req: Request, res: Response) {
  const filmStock =
    (req.query.film_stock as string) ||
    (req.query.preset as string) ||
    req.body?.film_stock ||
    req.body?.preset ||
    '1960s Technicolor 35mm';
  const format = (req.query.format as string) || req.body?.format || (req.query.preset ? 'cube' : 'json');

  const { profile, size, cubeText, values } = buildCubeLutData(filmStock, 17);

  if (format === 'cube') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="cinevault_${filmStock.toLowerCase().replace(/[^a-z0-9]/g, '_')}.cube"`
    );
    return res.send(cubeText);
  }

  if (format === 'lattice') {
    return res.json({
      success: true,
      film_stock: filmStock,
      size,
      profile,
      values
    });
  }

  return res.json({
    success: true,
    data: {
      film_stock: filmStock,
      size,
      profile,
      download_urls: {
        cube_lut: `/api/lut-generator/generate?film_stock=${encodeURIComponent(filmStock)}&format=cube`,
        lattice_json: `/api/lut-generator/generate?film_stock=${encodeURIComponent(filmStock)}&format=lattice`
      },
      nle_compatibility: ['Adobe Premiere Pro (Lumetri Color)', 'DaVinci Resolve', 'Final Cut Pro X', 'Avid Media Composer']
    }
  });
}

router.all('/', handleLutRequest);
router.all('/generate', handleLutRequest);

export default router;
