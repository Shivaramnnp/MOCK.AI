/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_GEMINI_API_KEY?: string;
  readonly VITE_GROQ_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module 'virtual:paper-manifest' {
  import type { PaperMetadata } from './data/exams/catalog';
  export const PAPER_MANIFEST: PaperMetadata[];
}

declare module 'virtual:paper-seed' {
  import type { ExamPaper } from './types';
  export const EAGER_TEST_PAPERS: ExamPaper[];
}
