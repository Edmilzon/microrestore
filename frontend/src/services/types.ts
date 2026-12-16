export type Source =
  | { kind: 'none' }
  | { kind: 'sample'; id: string; name: string }
  | { kind: 'file'; file: File; name: string }

export type View = 'home' | 'viewer' | 'benchmark' | 'gallery'
export type Status = 'idle' | 'loading' | 'success' | 'error'
export type LoadState = 'loading' | 'ready' | 'error'
