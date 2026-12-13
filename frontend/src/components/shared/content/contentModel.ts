import {
  BookOpen, Dumbbell, FileText, Gamepad2, HelpCircle, Video, type LucideIcon,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Tipos de conteúdo do plano                                          */
/* ------------------------------------------------------------------ */

export type ContentKind = 'LESSON' | 'VIDEO' | 'QUIZ' | 'EXERCISE' | 'READING' | 'WORDWALL';

export const CONTENT_KINDS: ContentKind[] = ['LESSON', 'VIDEO', 'QUIZ', 'EXERCISE', 'READING', 'WORDWALL'];

export const CONTENT_KIND_STYLE: Record<ContentKind, {
  icon: LucideIcon; color: string; bg: string; label: string; hint: string;
}> = {
  LESSON: { icon: FileText, color: '#1E88E5', bg: '#EFF6FF', label: 'Aula', hint: 'Layout em blocos: título, texto, pontos importantes...' },
  VIDEO: { icon: Video, color: '#8B5CF6', bg: '#F5F3FF', label: 'Vídeo', hint: 'Cole um link do YouTube' },
  QUIZ: { icon: HelpCircle, color: '#F59E0B', bg: '#FFFBEB', label: 'Quiz', hint: 'Perguntas com alternativas' },
  EXERCISE: { icon: Dumbbell, color: '#22C55E', bg: '#F0FDF4', label: 'Exercício', hint: 'Perguntas de resposta escrita' },
  READING: { icon: BookOpen, color: '#EF4444', bg: '#FEF2F2', label: 'Leitura', hint: 'Um PDF para o aluno ler' },
  WORDWALL: { icon: Gamepad2, color: '#F97316', bg: '#FFF7ED', label: 'Wordwall', hint: 'Jogo do Wordwall incorporado na página' },
};

export function kindOf(type?: string | null): ContentKind {
  return CONTENT_KINDS.includes(type as ContentKind) ? (type as ContentKind) : 'LESSON';
}

/* ------------------------------------------------------------------ */
/* Blocos da aula (LESSON)                                             */
/* ------------------------------------------------------------------ */

export type BlockType = 'heading' | 'text' | 'keypoints' | 'tip' | 'example' | 'vocabulary' | 'divider';

export interface VocabularyPair {
  term: string;
  meaning: string;
}

export interface LessonBlock {
  id: string;
  type: BlockType;
  text?: string;
  items?: string[];
  pairs?: VocabularyPair[];
}

export const BLOCK_LABEL: Record<BlockType, string> = {
  heading: 'Título',
  text: 'Texto',
  keypoints: 'Pontos importantes',
  tip: 'Dica / destaque',
  example: 'Exemplo',
  vocabulary: 'Vocabulário',
  divider: 'Divisor',
};

export const BLOCK_TYPES: BlockType[] = ['heading', 'text', 'keypoints', 'tip', 'example', 'vocabulary', 'divider'];

export function newId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function newBlock(type: BlockType): LessonBlock {
  const id = newId();
  switch (type) {
    case 'heading': return { id, type, text: 'Novo título' };
    case 'text': return { id, type, text: '' };
    case 'keypoints': return { id, type, items: ['', ''] };
    case 'tip': return { id, type, text: '' };
    case 'example': return { id, type, text: '' };
    case 'vocabulary': return { id, type, pairs: [{ term: '', meaning: '' }] };
    case 'divider': return { id, type };
  }
}

/** Layout pré-pronto de uma aula: o professor só preenche (e reorganiza se quiser). */
export function defaultLessonBlocks(): LessonBlock[] {
  return [
    { id: newId(), type: 'heading', text: 'Título da aula' },
    { id: newId(), type: 'text', text: 'Escreva aqui a introdução do tema: o que o aluno vai aprender e por quê.' },
    { id: newId(), type: 'keypoints', items: ['Primeiro ponto importante', 'Segundo ponto importante', 'Terceiro ponto importante'] },
    { id: newId(), type: 'example', text: 'Escreva um exemplo de uso.' },
    { id: newId(), type: 'tip', text: 'Uma dica ou atenção para o aluno.' },
  ];
}

const BLOCK_SET = new Set<string>(BLOCK_TYPES);

/** Lê o JSON salvo no banco; ignora blocos inválidos. */
export function parseBlocks(json?: string | null): LessonBlock[] {
  if (!json) return [];
  try {
    const parsed: unknown = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((b): b is LessonBlock => typeof b === 'object' && b !== null && BLOCK_SET.has((b as LessonBlock).type))
      .map((b) => ({
        id: typeof b.id === 'string' && b.id ? b.id : newId(),
        type: b.type,
        text: typeof b.text === 'string' ? b.text : undefined,
        items: Array.isArray(b.items) ? b.items.map(String) : undefined,
        pairs: Array.isArray(b.pairs)
          ? b.pairs.map((p) => ({ term: String(p?.term ?? ''), meaning: String(p?.meaning ?? '') }))
          : undefined,
      }));
  } catch {
    return [];
  }
}

/** Remove partes vazias antes de salvar. */
export function cleanBlocks(blocks: LessonBlock[]): LessonBlock[] {
  return blocks
    .map((b) => ({
      ...b,
      text: b.text?.trim() || undefined,
      items: b.items?.map((i) => i.trim()).filter(Boolean),
      pairs: b.pairs?.map((p) => ({ term: p.term.trim(), meaning: p.meaning.trim() })).filter((p) => p.term || p.meaning),
    }))
    .filter((b) => {
      if (b.type === 'divider') return true;
      if (b.type === 'keypoints') return (b.items?.length ?? 0) > 0;
      if (b.type === 'vocabulary') return (b.pairs?.length ?? 0) > 0;
      return Boolean(b.text);
    });
}

/** Versão em texto da aula (guardada em `content` para buscas e telas antigas). */
export function blocksToText(blocks: LessonBlock[]): string {
  return blocks.map((b) => {
    switch (b.type) {
      case 'keypoints': return (b.items ?? []).map((i) => `• ${i}`).join('\n');
      case 'vocabulary': return (b.pairs ?? []).map((p) => `${p.term} — ${p.meaning}`).join('\n');
      case 'divider': return '';
      default: return b.text ?? '';
    }
  }).filter(Boolean).join('\n\n');
}

/* ------------------------------------------------------------------ */
/* YouTube                                                              */
/* ------------------------------------------------------------------ */

const YOUTUBE_RE =
  /^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtube-nocookie\.com\/embed\/|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$/;

export function youtubeId(url?: string | null): string | null {
  if (!url) return null;
  const match = YOUTUBE_RE.exec(url.trim());
  return match ? match[1] : null;
}

export function youtubeEmbedUrl(url?: string | null): string | null {
  const id = youtubeId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null;
}

/* ------------------------------------------------------------------ */
/* Wordwall                                                             */
/* ------------------------------------------------------------------ */

export interface WordwallLink {
  /** Link normalizado (https://wordwall.net/...) */
  url: string;
  /** true quando é o link /embed/ do código de incorporação (pode ir num iframe) */
  embed: boolean;
}

/**
 * Aceita o código <iframe> copiado em Compartilhar → </> no Wordwall, o link /embed/
 * ou um link comum (/resource/..., /play/...). Mesmas regras do back-end (WordwallUrls).
 */
export function parseWordwall(raw?: string | null): WordwallLink | null {
  if (!raw?.trim()) return null;
  let value = raw.trim();
  const iframe = /<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i.exec(value);
  if (iframe) value = iframe[1].trim();
  value = value.replace(/&amp;/g, '&');
  if (value.startsWith('//')) value = `https:${value}`;
  else if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  try {
    const parsed = new URL(value);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'wordwall.net' && host !== 'www.wordwall.net') return null;
    if (parsed.pathname.length <= 1) return null;
    const url = `https://wordwall.net${parsed.pathname}${parsed.search}`;
    // /embed/<id> ou com idioma: /pt/embed/<id>, /es/embed/<id>...
    return { url, embed: /^\/(?:[A-Za-z]{2}(?:-[A-Za-z]{2,4})?\/)?embed\/[A-Za-z0-9]+\/?$/.test(parsed.pathname) };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Perguntas (QUIZ / EXERCISE)                                          */
/* ------------------------------------------------------------------ */

export interface QuestionDraft {
  key: string;
  /** id no banco (só para perguntas já salvas) */
  id?: string;
  statement: string;
  options: string[];
  correctIndex: number;
  /** resposta esperada (exercício) */
  answer: string;
  explanation: string;
  points: number;
}

export function newQuestion(kind: ContentKind): QuestionDraft {
  return {
    key: newId(),
    statement: '',
    options: kind === 'QUIZ' ? ['', '', ''] : [],
    correctIndex: 0,
    answer: '',
    explanation: '',
    points: 10,
  };
}

/* ------------------------------------------------------------------ */
/* Rascunho de conteúdo (usado pelo editor)                             */
/* ------------------------------------------------------------------ */

export interface ContentDraft {
  type: ContentKind;
  title: string;
  /** Texto livre: descrição do vídeo, enunciado do exercício, introdução da leitura... */
  text: string;
  blocks: LessonBlock[];
  videoUrl: string;
  /** Código de incorporação ou link do Wordwall */
  gameUrl: string;
  questions: QuestionDraft[];
  /** PDFs escolhidos antes do conteúdo existir no banco (enviados depois de criar). */
  pendingFiles: File[];
}

export interface ApiContentQuestion {
  id: string;
  statement?: string;
  questionType?: string;
  options?: string[];
  correctAnswer?: string | null;
  explanation?: string | null;
  points?: number;
}

export interface ApiContentLike {
  title?: string;
  content?: string;
  type?: string | null;
  videoUrl?: string | null;
  blocks?: string | null;
  questions?: ApiContentQuestion[];
  externalUrl?: string | null;
  embedUrl?: string | null;
}

const DEFAULT_TITLE: Record<ContentKind, string> = {
  LESSON: 'Nova aula',
  VIDEO: 'Novo vídeo',
  QUIZ: 'Novo quiz',
  EXERCISE: 'Novo exercício',
  READING: 'Nova leitura',
  WORDWALL: 'Novo jogo',
};

export function newDraft(type: ContentKind, title?: string): ContentDraft {
  return {
    type,
    title: title ?? DEFAULT_TITLE[type],
    text: '',
    blocks: type === 'LESSON' ? defaultLessonBlocks() : [],
    videoUrl: '',
    gameUrl: '',
    questions: type === 'QUIZ' || type === 'EXERCISE' ? [newQuestion(type)] : [],
    pendingFiles: [],
  };
}

export function draftFromContent(content: ApiContentLike): ContentDraft {
  const type = kindOf(content.type);
  let blocks = parseBlocks(content.blocks);
  // Conteúdo antigo (só texto): vira um bloco de texto para poder ser editado no novo layout.
  if (type === 'LESSON' && blocks.length === 0 && content.content?.trim()) {
    blocks = [{ id: newId(), type: 'text', text: content.content }];
  }
  return {
    type,
    title: content.title ?? '',
    text: type === 'LESSON' ? '' : content.content ?? '',
    blocks,
    videoUrl: content.videoUrl ?? '',
    gameUrl: content.externalUrl ?? '',
    questions: (content.questions ?? []).map((q) => {
      const options = q.options ?? [];
      const correctIndex = Math.max(0, options.indexOf(q.correctAnswer ?? ''));
      return {
        key: q.id,
        id: q.id,
        statement: q.statement ?? '',
        options,
        correctIndex,
        answer: options.length ? '' : q.correctAnswer ?? '',
        explanation: q.explanation ?? '',
        points: q.points ?? 10,
      };
    }),
    pendingFiles: [],
  };
}

export interface ContentPayload {
  title: string;
  content: string;
  orderIndex: number;
  type: ContentKind;
  videoUrl?: string | null;
  blocks?: string | null;
  externalUrl?: string | null;
  questions?: Array<{
    statement: string;
    questionType: 'MULTIPLE_CHOICE' | 'SHORT_ANSWER';
    options: string[];
    correctAnswer: string;
    explanation?: string;
    points: number;
  }>;
}

export function draftToPayload(draft: ContentDraft, orderIndex: number): ContentPayload {
  const base = { title: draft.title.trim(), orderIndex, type: draft.type };
  switch (draft.type) {
    case 'LESSON': {
      const blocks = cleanBlocks(draft.blocks);
      return { ...base, content: blocksToText(blocks), blocks: JSON.stringify(blocks) };
    }
    case 'VIDEO':
      return { ...base, content: draft.text.trim(), videoUrl: draft.videoUrl.trim() };
    case 'QUIZ':
    case 'EXERCISE':
      return {
        ...base,
        content: draft.text.trim(),
        questions: draft.questions.map((q) => {
          if (draft.type === 'QUIZ') {
            const options = q.options.map((o) => o.trim());
            const correct = options[q.correctIndex] ?? '';
            const filled = options.filter(Boolean);
            return {
              statement: q.statement.trim(), questionType: 'MULTIPLE_CHOICE' as const, options: filled,
              correctAnswer: correct, explanation: q.explanation.trim() || undefined, points: q.points,
            };
          }
          return {
            statement: q.statement.trim(), questionType: 'SHORT_ANSWER' as const, options: [],
            correctAnswer: q.answer.trim(), explanation: q.explanation.trim() || undefined, points: q.points,
          };
        }),
      };
    case 'READING':
      return { ...base, content: draft.text.trim() };
    case 'WORDWALL':
      return { ...base, content: draft.text.trim(), externalUrl: parseWordwall(draft.gameUrl)?.url ?? draft.gameUrl.trim() };
  }
}

/** Mensagem do primeiro problema do rascunho, ou null se puder salvar. */
export function validateDraft(draft: ContentDraft): string | null {
  if (!draft.title.trim()) return 'Dê um título ao conteúdo.';
  switch (draft.type) {
    case 'LESSON':
      return cleanBlocks(draft.blocks).length === 0 ? 'A aula precisa de pelo menos um bloco preenchido.' : null;
    case 'VIDEO':
      return youtubeId(draft.videoUrl) ? null : 'Cole um link válido do YouTube.';
    case 'QUIZ':
    case 'EXERCISE': {
      if (draft.questions.length === 0) return 'Adicione pelo menos uma pergunta.';
      for (const [i, q] of draft.questions.entries()) {
        const n = i + 1;
        if (!q.statement.trim()) return `Escreva o enunciado da pergunta ${n}.`;
        if (draft.type === 'QUIZ') {
          const filled = q.options.filter((o) => o.trim());
          if (filled.length < 2) return `A pergunta ${n} precisa de pelo menos 2 alternativas.`;
          if (!q.options[q.correctIndex]?.trim()) return `Marque a alternativa correta da pergunta ${n}.`;
          const trimmed = filled.map((o) => o.trim());
          if (new Set(trimmed).size !== trimmed.length) return `A pergunta ${n} tem alternativas repetidas.`;
        } else if (!q.answer.trim()) {
          return `Escreva a resposta esperada da pergunta ${n}.`;
        }
      }
      return null;
    }
    case 'READING':
      return null;
    case 'WORDWALL':
      return parseWordwall(draft.gameUrl) ? null : 'Cole o código de incorporação (ou o link) do jogo do Wordwall.';
  }
}

export function isPdf(attachment: { contentType: string; name: string }) {
  return attachment.contentType === 'application/pdf' || attachment.name.toLowerCase().endsWith('.pdf');
}
