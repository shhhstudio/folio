import {z} from 'zod';
import type {CSSProperties} from 'react';

export const designThemes = ['neutral', 'paper90', 'gazette', 'aperture', 'fieldwork'] as const;
export type DesignTheme = typeof designThemes[number];
export const designThemeSchema = z.enum(designThemes);

export const tones = ['paper','blue','salmon','yellow','indigo','orange'] as const;
export type Tone = typeof tones[number];
export const toneSchema = z.enum(tones);

const toneNames: Record<Tone,string> = {
  paper:'Fond', blue:'Accent', salmon:'Secondaire', yellow:'Surface douce', indigo:'Accent profond', orange:'Accent ponctuel',
};

export const toneUses: Record<Tone,string> = {
  paper:'Default surface for reading, photographs and most sections.',
  blue:'Primary emphasis for a call to action or a key section.',
  salmon:'Secondary surface for quotes, introductions or interludes.',
  yellow:'Quiet emphasis for a highlight, list or feature.',
  indigo:'Deep accent for a rare change of rhythm.',
  orange:'Occasional accent for a single highlight.',
};

export const themeNames: Record<DesignTheme, string> = {
  neutral: 'Neutral', paper90: 'Paper90', gazette: 'Gazette', aperture: 'Aperture', fieldwork: 'Fieldwork',
};

export const themePalettes = {
  neutral: {light: '#ffffff', dark: '#16191e', accent: '#334155', salmon: '#e2e8f0', yellow: '#f1f5f9', indigo: '#252a38', orange: '#d7dde5'},
  paper90: {light: '#f6f1e7', dark: '#20201e', accent: '#3d62a8', salmon: '#e1907d', yellow: '#e8bb4a', indigo: '#363752', orange: '#cd6a24'},
  gazette: {light: '#f6f2f5', dark: '#231e28', accent: '#50334d', salmon: '#e6cedd', yellow: '#e6e6cf', indigo: '#373651', orange: '#d68b70'},
  aperture: {light: '#eff0eb', dark: '#191e1c', accent: '#27443d', salmon: '#d3cabc', yellow: '#d6dac7', indigo: '#25333b', orange: '#c89373'},
  fieldwork: {light: '#f5f4ec', dark: '#1e241b', accent: '#263e2e', salmon: '#eac9b5', yellow: '#dce5bc', indigo: '#333855', orange: '#d89570'},
} satisfies Record<DesignTheme, Record<string, string>>;

export const fontNames = {system: 'System sans', grotesk: 'Helvetica', serif: 'Georgia', classic: 'Palatino', mono: 'Monospace'};
const fonts = {
  system: 'system-ui, sans-serif',
  grotesk: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  serif: 'Georgia, serif',
  classic: '"Palatino Linotype", Palatino, Georgia, serif',
  mono: 'ui-monospace, Menlo, Consolas, monospace',
};
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const paletteEntrySchema = z.strictObject({
  name: z.string().max(36).optional(),
  light: color.optional(),
  dark: color.optional(),
});
const paletteSchema = z.partialRecord(toneSchema,paletteEntrySchema);
export const designSettingsSchema = z.strictObject({
  palette: paletteSchema.optional(),
  light: color.optional(),
  dark: color.optional(),
  accent: color.optional(),
  displayFont: z.enum(['system', 'grotesk', 'serif', 'classic', 'mono']).optional(),
  bodyFont: z.enum(['system', 'grotesk', 'serif', 'classic', 'mono']).optional(),
  scale: z.number().int().min(80).max(120).optional(),
  spacing: z.number().int().min(65).max(135).optional(),
  radius: z.number().int().min(0).max(32).optional(),
  width: z.number().int().min(56).max(96).optional(),
  grain: z.boolean().optional(),
});
export type DesignSettings = z.infer<typeof designSettingsSchema>;
export const designLibrarySchema = z.partialRecord(designThemeSchema, designSettingsSchema);
export type DesignLibrary = z.infer<typeof designLibrarySchema>;

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(start => {
    const s = parseInt(hex.slice(start, start + 2), 16) / 255;
    return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
  });
  return r * .2126 + g * .7152 + b * .0722;
}

export function contrastingInk(hex: string) {
  return luminance(hex) > .179 ? '#000000' : '#ffffff';
}

function colorPair(background:string, foreground=contrastingInk(background)) {
  const levels=[luminance(background),luminance(foreground)].sort((a,b)=>b-a);
  return {background,foreground,contrast:Math.round((levels[0]+.05)/(levels[1]+.05)*100)/100};
}

function tint(color:string,base:string) {
  return '#'+[1,3,5].map(i=>Math.round(parseInt(color.slice(i,i+2),16)*.25+parseInt(base.slice(i,i+2),16)*.75).toString(16).padStart(2,'0')).join('');
}

function takesTint(tone:Tone, theme:DesignTheme) {
  return !['neutral','paper90'].includes(theme) && (tone==='salmon'||tone==='yellow'||tone==='orange');
}

const themeInk = {
  neutral:{light:'#17191c',dark:'#f5f6f7'},paper90:{light:'#1b1a17',dark:'#f6f1e7'},
  gazette:{light:'#34223a',dark:'#f5edf6'},aperture:{light:'#1d2420',dark:'#ebefec'},fieldwork:{light:'#1f2b20',dark:'#f0f3e5'},
};

export function resolvePalette(theme:DesignTheme,settings:DesignSettings={}) {
  const defaults=themePalettes[theme];
  const baseLight=settings.palette?.paper?.light??settings.light;
  const baseDark=settings.palette?.paper?.dark??settings.dark;
  const result=tones.map(id=>{
    const entry=settings.palette?.[id];
    const name=entry?.name?.trim()||toneNames[id];
    if(id==='paper')return {
      id,name,usage:toneUses[id],
      light:colorPair(baseLight??defaults.light,baseLight?undefined:themeInk[theme].light),
      dark:colorPair(baseDark??defaults.dark,baseDark?undefined:themeInk[theme].dark),
    };
    const customLight=entry?.light??(id==='blue'?settings.accent:undefined);
    const light=customLight??defaults[id==='blue'?'accent':id];
    const lightInk=customLight?contrastingInk(light):id==='blue'||id==='indigo'?'#fff8ee':'#1b1a17';
    const tinted=takesTint(id,theme);
    const dark=entry?.dark??(tinted?tint(light,baseDark??defaults.dark):light);
    const darkInk=entry?.dark||(tinted&&(customLight||baseDark))?contrastingInk(dark):tinted?themeInk[theme].dark:lightInk;
    return {id,name,usage:toneUses[id],light:colorPair(light,lightInk),dark:colorPair(dark,darkInk)};
  });
  return result;
}

export function mergeDesignSettings(current:DesignSettings,patch:DesignSettings):DesignSettings {
  const merged={...current,...patch};
  if(patch.palette){
    merged.palette={...current.palette};
    for(const id of tones)if(patch.palette[id])merged.palette[id]={...current.palette?.[id],...patch.palette[id]};
  }
  return merged;
}

export function designVariables(settings: DesignSettings = {},theme:DesignTheme='neutral'): CSSProperties {
  const vars: Record<string, string | number> = {};
  const light=settings.palette?.paper?.light??settings.light;
  const dark=settings.palette?.paper?.dark??settings.dark;
  if (light) {
    vars['--light-custom'] = light;
    vars['--light-ink'] = contrastingInk(light);
  }
  if (dark) {
    vars['--dark-custom'] = dark;
    vars['--dark-ink'] = contrastingInk(dark);
  }
  if (settings.accent) {
    vars['--blue'] = settings.accent;
    vars['--on-blue'] = contrastingInk(settings.accent);
  }
  for(const entry of resolvePalette(theme,settings)){
    const {id}=entry;
    if(id==='paper')continue;
    const custom=settings.palette?.[id];
    if(custom?.light||custom?.dark||(dark&&takesTint(id,theme))){
      for(const mode of ['light','dark'] as const){
        const pair=entry[mode];
        vars[`--palette-${id}-${mode}`]=pair.background;
        vars[`--palette-${id}-${mode}-ink`]=pair.foreground;
      }
    }
    if(custom?.light)vars['--'+id]=custom.light;
  }
  if (settings.displayFont) vars['--sans'] = fonts[settings.displayFont];
  if (settings.bodyFont) vars['--body-font'] = fonts[settings.bodyFont];
  if (settings.scale !== undefined) vars['--type-scale'] = settings.scale / 100;
  if (settings.spacing !== undefined) vars['--space-scale'] = settings.spacing / 100;
  if (settings.radius !== undefined) vars['--radius'] = settings.radius + 'px';
  if (settings.width !== undefined) vars['--wrap'] = settings.width + 'rem';
  if (settings.grain !== undefined) vars['--grain'] = settings.grain ? "url('/folio-assets/grain.png')" : 'none';
  return vars as CSSProperties;
}
