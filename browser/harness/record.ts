export type Styles = Readonly<Record<string, string>>;

export interface ProbeAt {
  readonly styles: Styles;
  readonly states: Readonly<Record<string, Styles>>;
  readonly box?: { readonly width: number; readonly height: number; readonly top?: number; readonly left?: number };
}

export interface ApplePage {
  readonly file: string;
  readonly name: string;
  readonly url: string;
  readonly browser: string;
  readonly date: string;
  // the digest of what each probe was read by (reference/records.ts's digestOf), which its probe's test holds to its spec
  readonly readBy: Readonly<Record<string, string>>;
  readonly probes: Readonly<Record<string, Readonly<Partial<Record<number, ProbeAt>>>>>;
}

export interface AscPage {
  readonly file: string;
  readonly name: string;
  readonly path: string;
  readonly browser: string;
  readonly date: string;
  readonly width: number;
  readonly readBy: Readonly<Record<string, string>>;
  readonly probes: Readonly<Record<string, { readonly styles: Styles; readonly box?: Box }>>;
}

export interface Box {
  readonly width: number;
  readonly height: number;
}

export interface AscTokens {
  readonly file: string;
  readonly browser: string;
  readonly date: string;
  readonly tokens: Readonly<Record<string, string>>;
}
