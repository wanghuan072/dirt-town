export type Entry = { slug: string; title: string; description: string; source: string };
export type DetailRow = readonly [string, string];
export type Machine = Entry & { type: string; power: number | null; mass: number | null; price: number | null; sites: string[]; art: string | null; available?: boolean; speed?: number | null; acquisition?: string; specs?: readonly DetailRow[] };
export type Attachment = Entry & { type: string; price: number | null; machine: string | null; site: string | null; available?: boolean; fit?: string[]; specs?: readonly DetailRow[]; note?: string };
export type Material = Entry & { type: string; price: number | null; density: number; colors: string[]; specs?: readonly DetailRow[] };
export type Region = Entry & { bounds: [number, number, number, number]; points: [string, string, number, number, string][] };
export type Article = { title: string; description: string; path: string; icon?: string; art?: string | null; group?: string; type?: 'Article' | 'WebApplication' | 'CollectionPage'; date?: string | null; source?: string; sections?: [string, string][]; related?: string[]; };
