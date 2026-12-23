import { ModelCapabilities, ModelEntry } from './models';

export interface KnownIssue {
  key: string;
  title: string;
  body: string;
}

const ALL_ISSUES: Record<string, KnownIssue> = {
  spatial_silent: {
    key: 'spatial_silent',
    title: '3D audio may sound the same',
    body: 'Some owners hear no spatial effect on this model. We do not know yet if the earbuds or the app cause it.',
  },
  hires_no_codec: {
    key: 'hires_no_codec',
    title: 'High-quality audio changes nothing',
    body: 'This model supports only SBC and AAC, so the earbuds have no high-quality codec. The switch turns on, but the sound does not change.',
  },
  hires_spatial: {
    key: 'hires_spatial',
    title: 'High-quality audio and 3D audio',
    body: 'The earbuds run only one of them. Turning one on turns the other off.',
  },
  web_bt: {
    key: 'web_bt',
    title: 'Browser Bluetooth limitation',
    body: 'Web browsers cannot open Classic Bluetooth RFCOMM/SPP sockets used by earbuds. QuickBuds web mode runs an interactive simulator backed by the real model catalog and protocol rules.',
  },
};

export function getKnownIssues(model: ModelEntry, caps: ModelCapabilities): KnownIssue[] {
  const keys = new Set<string>(['web_bt']);
  for (const k of caps.knownIssues) keys.add(k);
  if (caps.hasHiRes && caps.hasSpatial && !caps.isSoundcore) keys.add('hires_spatial');
  if (caps.hasHiRes && caps.codecs.length > 0 && !caps.bestHiResCodec) keys.add('hires_no_codec');
  return Object.values(ALL_ISSUES).filter((issue) => keys.has(issue.key));
}
