import { useRef, useState, type ReactNode } from 'react';
import { Reorder, useDragControls } from 'motion/react';
import {
  ArrowDown, ArrowUp, CheckCircle2, Circle, Copy, Eye, FileUp, GripVertical, Heading, Lightbulb, List,
  Minus, PenLine, Plus, Quote, Sparkles, Trash2, Type, X, type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import type { AttachmentDTO } from '../../../services/fileService';
import { MAX_FILE_SIZE_MB, formatFileSize } from '../../../services/fileService';
import { AttachmentList, FileUploadButton } from '../../shared/Attachments';
import {
  BLOCK_LABEL, BLOCK_TYPES, CONTENT_KINDS, CONTENT_KIND_STYLE, cleanBlocks, defaultLessonBlocks, newBlock, newId,
  isPdf, newQuestion, parseWordwall, type BlockType, type ContentDraft, type ContentKind, type LessonBlock, type QuestionDraft,
  type VocabularyPair,
} from '../../shared/content/contentModel';
import { LessonBlocksView, PdfReader, QuestionsAnswerKey, WordwallGame, YouTubeEmbed } from '../../shared/content/ContentViews';
import { useDragAutoScroll } from '../../shared/content/useDragAutoScroll';
import { confirmAction } from '../../shared/confirm';

export const builderInput =
  'w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-[#1E88E5] focus:ring-2 focus:ring-[#1E88E5]/10 transition-all';

const BLOCK_ICON: Record<BlockType, LucideIcon> = {
  heading: Heading,
  text: Type,
  keypoints: List,
  tip: Lightbulb,
  example: Quote,
  vocabulary: Sparkles,
  divider: Minus,
};

const BLOCK_COLOR: Record<BlockType, string> = {
  heading: '#111827',
  text: '#374151',
  keypoints: '#1E88E5',
  tip: '#F59E0B',
  example: '#22C55E',
  vocabulary: '#8B5CF6',
  divider: '#9CA3AF',
};

/* ------------------------------------------------------------------ */
/* Seletor de tipo                                                      */
/* ------------------------------------------------------------------ */

export function ContentKindPicker({ value, onPick, compact = false }: {
  value?: ContentKind; onPick: (kind: ContentKind) => void; compact?: boolean;
}) {
  return (
    <div className={compact ? 'flex flex-wrap gap-2' : 'grid grid-cols-3 sm:grid-cols-6 gap-2'}>
      {CONTENT_KINDS.map((kind) => {
        const style = CONTENT_KIND_STYLE[kind];
        const Icon = style.icon;
        const active = value === kind;
        return (
          <button
            key={kind}
            type="button"
            onClick={() => onPick(kind)}
            title={style.hint}
            className={compact
              ? 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all hover:shadow-sm'
              : 'flex flex-col items-center gap-1 px-2 py-3 rounded-xl text-xs font-semibold border-2 transition-all hover:shadow-sm'}
            style={{
              borderColor: active ? style.color : `${style.color}30`,
              background: active ? style.bg : compact ? style.bg : 'white',
              color: style.color,
            }}
          >
            <Icon className={compact ? 'w-3 h-3' : 'w-5 h-5'} />
            {style.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Editor principal                                                     */
/* ------------------------------------------------------------------ */

interface ContentBuilderProps {
  draft: ContentDraft;
  onChange: (draft: ContentDraft) => void;
  /** Quando o conteúdo já existe no banco: anexos enviados direto. */
  contentId?: string;
  attachments?: AttachmentDTO[];
  onAttachmentsChange?: (attachments: AttachmentDTO[]) => void;
}

export function ContentBuilder({ draft, onChange, contentId, attachments = [], onAttachmentsChange }: ContentBuilderProps) {
  const [preview, setPreview] = useState(false);
  const set = (patch: Partial<ContentDraft>) => onChange({ ...draft, ...patch });

  const changeType = (type: ContentKind) => {
    if (type === draft.type) return;
    onChange({
      ...draft,
      type,
      blocks: type === 'LESSON' && draft.blocks.length === 0 ? defaultLessonBlocks() : draft.blocks,
      questions: (type === 'QUIZ' || type === 'EXERCISE') && (draft.questions.length === 0 || draft.type !== type)
        ? [newQuestion(type)]
        : draft.questions,
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-[#6B7280]">Tipo de conteúdo</label>
        <ContentKindPicker value={draft.type} onPick={changeType} />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-2">
        <div className="flex-1 min-w-0">
          <label className="block text-xs font-semibold text-[#6B7280] mb-1">Título</label>
          <input className={builderInput} value={draft.title} onChange={(e) => set({ title: e.target.value })}
                 placeholder="Ex.: Present Perfect — introdução" maxLength={255} />
        </div>
        <button
          type="button"
          onClick={() => setPreview(!preview)}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${preview ? 'bg-[#1E88E5] border-[#1E88E5] text-white' : 'bg-white border-gray-200 text-[#374151] hover:border-[#1E88E5] hover:text-[#1E88E5]'}`}
        >
          {preview ? <PenLine className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {preview ? 'Voltar a editar' : 'Ver como aluno'}
        </button>
      </div>

      {preview ? (
        <DraftPreview draft={draft} attachments={attachments} />
      ) : (
        <>
          {draft.type === 'LESSON' && <LessonBlocksEditor blocks={draft.blocks} onChange={(blocks) => set({ blocks })} />}
          {draft.type === 'VIDEO' && <VideoEditor draft={draft} set={set} />}
          {(draft.type === 'QUIZ' || draft.type === 'EXERCISE') && <QuestionsEditor draft={draft} set={set} />}
          {draft.type === 'WORDWALL' && <WordwallEditor draft={draft} set={set} />}
          {draft.type === 'READING' && (
            <ReadingEditor draft={draft} set={set} contentId={contentId}
                           attachments={attachments} onAttachmentsChange={onAttachmentsChange} />
          )}
        </>
      )}
    </div>
  );
}

function DraftPreview({ draft, attachments }: { draft: ContentDraft; attachments: AttachmentDTO[] }) {
  const pdf = attachments.find(isPdf);
  return (
    <div className="rounded-2xl border border-dashed border-[#1E88E5]/40 bg-white p-4 sm:p-5 space-y-4">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[#1E88E5]">Prévia · como o aluno verá</div>
      <h3 className="text-base font-semibold text-[#111827]">{draft.title || 'Sem título'}</h3>
      {draft.type === 'LESSON' && <LessonBlocksView blocks={cleanBlocks(draft.blocks)} />}
      {draft.type !== 'LESSON' && draft.text.trim() && (
        <p className="text-sm text-[#374151] whitespace-pre-wrap">{draft.text}</p>
      )}
      {draft.type === 'VIDEO' && <YouTubeEmbed url={draft.videoUrl} title={draft.title} />}
      {draft.type === 'WORDWALL' && <WordwallGame url={draft.gameUrl} title={draft.title} />}
      {(draft.type === 'QUIZ' || draft.type === 'EXERCISE') && (
        <QuestionsAnswerKey questions={draft.questions.map((q) => ({
          id: q.key,
          statement: q.statement || '(sem enunciado)',
          options: draft.type === 'QUIZ' ? q.options.filter((o) => o.trim()) : [],
          correctAnswer: draft.type === 'QUIZ' ? q.options[q.correctIndex] : q.answer,
          explanation: q.explanation,
          points: q.points,
        }))} />
      )}
      {draft.type === 'READING' && (pdf
        ? <PdfReader attachment={pdf} />
        : <div className="text-sm text-[#9CA3AF]">{draft.pendingFiles.length ? 'O PDF será exibido depois de salvar.' : 'Nenhum PDF enviado ainda.'}</div>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Aula em blocos — arrastar para reorganizar                           */
/* ------------------------------------------------------------------ */

export function LessonBlocksEditor({ blocks, onChange }: { blocks: LessonBlock[]; onChange: (blocks: LessonBlock[]) => void }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const byId = new Map(blocks.map((b) => [b.id, b]));

  const insert = (type: BlockType) => {
    const block = newBlock(type);
    const index = activeId ? blocks.findIndex((b) => b.id === activeId) : -1;
    const next = [...blocks];
    next.splice(index >= 0 ? index + 1 : next.length, 0, block);
    onChange(next);
    setActiveId(block.id);
  };

  const update = (id: string, patch: Partial<LessonBlock>) =>
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-white border border-gray-100 p-3">
        <div className="text-xs font-semibold text-[#6B7280] mb-2">
          Adicionar bloco <span className="font-normal text-[#9CA3AF]">· entra {activeId ? 'abaixo do bloco selecionado' : 'no final'}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {BLOCK_TYPES.map((type) => {
            const Icon = BLOCK_ICON[type];
            return (
              <button key={type} type="button" onClick={() => insert(type)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-gray-200 bg-[#F8FAFC] hover:bg-white hover:shadow-sm transition-all"
                      style={{ color: BLOCK_COLOR[type] }}>
                <Icon className="w-3.5 h-3.5" /> {BLOCK_LABEL[type]}
              </button>
            );
          })}
          <button type="button" onClick={async () => {
                    const ok = await confirmAction({
                      tone: 'warning',
                      title: 'Restaurar o layout padrão?',
                      description: 'Os blocos atuais da aula serão substituídos pelo layout padrão (título, texto, pontos importantes, exemplo e dica).',
                      confirmLabel: 'Restaurar',
                    });
                    if (ok) { onChange(defaultLessonBlocks()); toast.success('Layout padrão restaurado.'); }
                  }}
                  className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[#6B7280] hover:text-[#1E88E5]">
            Restaurar layout padrão
          </button>
        </div>
      </div>

      {blocks.length === 0 && (
        <div className="text-center text-sm text-[#9CA3AF] border-2 border-dashed border-gray-200 rounded-2xl p-6">
          Nenhum bloco. Use os botões acima para montar a aula.
        </div>
      )}

      <Reorder.Group axis="y" values={blocks.map((b) => b.id)}
                     onReorder={(ids: string[]) => onChange(ids.map((id) => byId.get(id)!).filter(Boolean))}
                     className="space-y-2">
        {blocks.map((block, index) => (
          <DraggableCard
            key={block.id}
            id={block.id}
            active={activeId === block.id}
            onActivate={() => setActiveId(block.id)}
            icon={BLOCK_ICON[block.type]}
            color={BLOCK_COLOR[block.type]}
            label={BLOCK_LABEL[block.type]}
            canUp={index > 0}
            canDown={index < blocks.length - 1}
            onUp={() => move(index, -1)}
            onDown={() => move(index, 1)}
            onDuplicate={() => {
              const next = [...blocks];
              next.splice(index + 1, 0, { ...structuredClone(block), id: newId() });
              onChange(next);
            }}
            onRemove={() => {
              onChange(blocks.filter((b) => b.id !== block.id));
              if (activeId === block.id) setActiveId(null);
            }}
          >
            <BlockFields block={block} onChange={(patch) => update(block.id, patch)} />
          </DraggableCard>
        ))}
      </Reorder.Group>
    </div>
  );
}

interface DraggableCardProps {
  id: string;
  icon: LucideIcon;
  color: string;
  label: string;
  active?: boolean;
  onActivate?: () => void;
  canUp: boolean;
  canDown: boolean;
  onUp: () => void;
  onDown: () => void;
  onDuplicate?: () => void;
  onRemove: () => void;
  extra?: ReactNode;
  children: ReactNode;
}

/** Cartão arrastável pela alça (funciona com mouse e toque). */
export function DraggableCard({
  id, icon: Icon, color, label, active, onActivate, canUp, canDown, onUp, onDown, onDuplicate, onRemove, extra, children,
}: DraggableCardProps) {
  const controls = useDragControls();
  const autoScroll = useDragAutoScroll();
  return (
    <Reorder.Item
      value={id}
      layout="position"
      dragListener={false}
      dragControls={controls}
      onDragStart={autoScroll.start}
      onDrag={autoScroll.move}
      onDragEnd={autoScroll.stop}
      onFocusCapture={onActivate}
      onPointerDownCapture={onActivate}
      className={`relative bg-white rounded-2xl border transition-shadow ${active ? 'border-[#1E88E5]/50 ring-2 ring-[#1E88E5]/10' : 'border-gray-100'}`}
      whileDrag={{ scale: 1.02, boxShadow: '0 12px 32px rgba(17,24,39,0.15)', zIndex: 10 }}
    >
      <div className="flex items-center gap-1.5 px-2 sm:px-3 py-2 border-b border-gray-50">
        <button
          type="button"
          aria-label="Arrastar para reordenar"
          title="Arraste para mudar de lugar"
          onPointerDown={(e) => { e.preventDefault(); controls.start(e); }}
          className="touch-none cursor-grab active:cursor-grabbing p-1 -ml-1 rounded-lg text-[#9CA3AF] hover:text-[#374151] hover:bg-gray-50"
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold min-w-0" style={{ color }}>
          <Icon className="w-3.5 h-3.5 flex-shrink-0" /> <span className="truncate">{label}</span>
        </span>
        {extra}
        <div className="ml-auto flex items-center">
          <IconButton label="Subir" disabled={!canUp} onClick={onUp}><ArrowUp className="w-3.5 h-3.5" /></IconButton>
          <IconButton label="Descer" disabled={!canDown} onClick={onDown}><ArrowDown className="w-3.5 h-3.5" /></IconButton>
          {onDuplicate && <IconButton label="Duplicar" onClick={onDuplicate}><Copy className="w-3.5 h-3.5" /></IconButton>}
          <IconButton label="Remover" danger onClick={onRemove}><Trash2 className="w-3.5 h-3.5" /></IconButton>
        </div>
      </div>
      <div className="p-3">{children}</div>
    </Reorder.Item>
  );
}

function IconButton({ label, onClick, disabled, danger, children }: {
  label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode;
}) {
  return (
    <button type="button" title={label} aria-label={label} disabled={disabled} onClick={onClick}
            className={`p-1.5 rounded-lg transition-colors disabled:opacity-30 disabled:pointer-events-none ${danger ? 'text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2]' : 'text-[#9CA3AF] hover:text-[#1E88E5] hover:bg-[#EFF6FF]'}`}>
      {children}
    </button>
  );
}

function BlockFields({ block, onChange }: { block: LessonBlock; onChange: (patch: Partial<LessonBlock>) => void }) {
  switch (block.type) {
    case 'heading':
      return <input className={`${builderInput} text-base font-bold`} value={block.text ?? ''} placeholder="Título da seção"
                    onChange={(e) => onChange({ text: e.target.value })} />;
    case 'text':
      return <textarea className={`${builderInput} min-h-28 resize-y leading-relaxed`} value={block.text ?? ''}
                       placeholder="Escreva o conteúdo..." onChange={(e) => onChange({ text: e.target.value })} />;
    case 'tip':
      return <textarea className={`${builderInput} min-h-16 resize-y bg-[#FFFBEB] border-[#FDE68A]`} value={block.text ?? ''}
                       placeholder="Dica, atenção ou curiosidade" onChange={(e) => onChange({ text: e.target.value })} />;
    case 'example':
      return <textarea className={`${builderInput} min-h-16 resize-y italic bg-[#F0FDF4] border-[#BBF7D0]`} value={block.text ?? ''}
                       placeholder="Ex.: I have lived here for 5 years." onChange={(e) => onChange({ text: e.target.value })} />;
    case 'keypoints':
      return <ListField items={block.items ?? []} onChange={(items) => onChange({ items })} />;
    case 'vocabulary':
      return <VocabularyField pairs={block.pairs ?? []} onChange={(pairs) => onChange({ pairs })} />;
    case 'divider':
      return <hr className="border-t border-dashed border-gray-200 my-1" />;
  }
}

function ListField({ items, onChange }: { items: string[]; onChange: (items: string[]) => void }) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const add = (at = items.length) => {
    const next = [...items];
    next.splice(at, 0, '');
    onChange(next);
    requestAnimationFrame(() => refs.current[at]?.focus());
  };
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1E88E5] flex-shrink-0" />
          <input
            ref={(el) => { refs.current[i] = el; }}
            className={builderInput}
            value={item}
            placeholder={`Ponto ${i + 1}`}
            onChange={(e) => onChange(items.map((v, j) => (j === i ? e.target.value : v)))}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(i + 1); } }}
          />
          <button type="button" aria-label="Remover ponto" onClick={() => onChange(items.filter((_, j) => j !== i))}
                  className="p-1.5 text-[#9CA3AF] hover:text-[#EF4444]"><X className="w-3.5 h-3.5" /></button>
        </div>
      ))}
      <button type="button" onClick={() => add()} className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E88E5] px-1 py-1">
        <Plus className="w-3.5 h-3.5" /> Adicionar ponto
      </button>
    </div>
  );
}

function VocabularyField({ pairs, onChange }: { pairs: VocabularyPair[]; onChange: (pairs: VocabularyPair[]) => void }) {
  return (
    <div className="space-y-1.5">
      {pairs.map((pair, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] gap-1.5 items-center">
          <input className={`${builderInput} font-semibold`} value={pair.term} placeholder="Palavra / expressão"
                 onChange={(e) => onChange(pairs.map((p, j) => (j === i ? { ...p, term: e.target.value } : p)))} />
          <button type="button" aria-label="Remover palavra" onClick={() => onChange(pairs.filter((_, j) => j !== i))}
                  className="sm:order-last p-1.5 text-[#9CA3AF] hover:text-[#EF4444]"><X className="w-3.5 h-3.5" /></button>
          <input className={`${builderInput} col-span-2 sm:col-span-1`} value={pair.meaning} placeholder="Significado / tradução"
                 onChange={(e) => onChange(pairs.map((p, j) => (j === i ? { ...p, meaning: e.target.value } : p)))} />
        </div>
      ))}
      <button type="button" onClick={() => onChange([...pairs, { term: '', meaning: '' }])}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B5CF6] px-1 py-1">
        <Plus className="w-3.5 h-3.5" /> Adicionar palavra
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Vídeo                                                                */
/* ------------------------------------------------------------------ */

function VideoEditor({ draft, set }: { draft: ContentDraft; set: (patch: Partial<ContentDraft>) => void }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-[#6B7280] mb-1">Link do YouTube</label>
          <input className={builderInput} value={draft.videoUrl} inputMode="url"
                 placeholder="https://www.youtube.com/watch?v=..."
                 onChange={(e) => set({ videoUrl: e.target.value })} />
          <p className="text-[11px] text-[#9CA3AF] mt-1">Aceita links de vídeo, Shorts e youtu.be.</p>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B7280] mb-1">Descrição (opcional)</label>
          <textarea className={`${builderInput} min-h-24 resize-y`} value={draft.text}
                    placeholder="O que o aluno deve observar no vídeo?"
                    onChange={(e) => set({ text: e.target.value })} />
        </div>
      </div>
      <YouTubeEmbed url={draft.videoUrl} title={draft.title || 'Prévia do vídeo'} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Quiz e exercício                                                     */
/* ------------------------------------------------------------------ */

function QuestionsEditor({ draft, set }: { draft: ContentDraft; set: (patch: Partial<ContentDraft>) => void }) {
  const isQuiz = draft.type === 'QUIZ';
  const questions = draft.questions;
  const byKey = new Map(questions.map((q) => [q.key, q]));
  const update = (key: string, patch: Partial<QuestionDraft>) =>
    set({ questions: questions.map((q) => (q.key === key ? { ...q, ...patch } : q)) });
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    [next[index], next[target]] = [next[target], next[index]];
    set({ questions: next });
  };
  const total = questions.reduce((sum, q) => sum + (q.points || 0), 0);

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-semibold text-[#6B7280] mb-1">
          {isQuiz ? 'Instruções (opcional)' : 'Enunciado do exercício'}
        </label>
        <textarea className={`${builderInput} min-h-16 resize-y`} value={draft.text}
                  placeholder={isQuiz ? 'Ex.: Escolha a alternativa correta.' : 'Ex.: Complete as frases com o verbo no Present Perfect.'}
                  onChange={(e) => set({ text: e.target.value })} />
      </div>

      <div className="flex items-center justify-between text-xs text-[#6B7280]">
        <span>{questions.length} {questions.length === 1 ? 'pergunta' : 'perguntas'}</span>
        <span className="font-semibold text-[#B45309]">Total: {total} pts</span>
      </div>

      <Reorder.Group axis="y" values={questions.map((q) => q.key)}
                     onReorder={(keys: string[]) => set({ questions: keys.map((k) => byKey.get(k)!).filter(Boolean) })}
                     className="space-y-2">
        {questions.map((q, index) => (
          <DraggableCard
            key={q.key}
            id={q.key}
            icon={CONTENT_KIND_STYLE[draft.type].icon}
            color={CONTENT_KIND_STYLE[draft.type].color}
            label={`Pergunta ${index + 1}`}
            canUp={index > 0}
            canDown={index < questions.length - 1}
            onUp={() => move(index, -1)}
            onDown={() => move(index, 1)}
            onDuplicate={() => {
              const next = [...questions];
              next.splice(index + 1, 0, { ...structuredClone(q), key: newId(), id: undefined });
              set({ questions: next });
            }}
            onRemove={() => {
              if (questions.length === 1) { toast.error('O conteúdo precisa de pelo menos uma pergunta.'); return; }
              set({ questions: questions.filter((x) => x.key !== q.key) });
            }}
            extra={
              <label className="hidden sm:flex items-center gap-1 ml-2 text-[11px] text-[#6B7280]">
                <input type="number" min={0} max={1000} value={q.points}
                       onChange={(e) => update(q.key, { points: Math.max(0, Number(e.target.value) || 0) })}
                       className="w-14 px-2 py-1 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-[#1E88E5]" />
                pts
              </label>
            }
          >
            <QuestionFields isQuiz={isQuiz} question={q} onChange={(patch) => update(q.key, patch)} />
          </DraggableCard>
        ))}
      </Reorder.Group>

      <button type="button" onClick={() => set({ questions: [...questions, newQuestion(draft.type)] })}
              className="w-full py-2.5 rounded-xl border-2 border-dashed border-gray-200 text-xs font-semibold text-[#1E88E5] hover:border-[#1E88E5] hover:bg-[#EFF6FF] flex items-center justify-center gap-1.5 transition-colors">
        <Plus className="w-3.5 h-3.5" /> Adicionar pergunta
      </button>
    </div>
  );
}

function QuestionFields({ isQuiz, question, onChange }: {
  isQuiz: boolean; question: QuestionDraft; onChange: (patch: Partial<QuestionDraft>) => void;
}) {
  const setOption = (i: number, value: string) => onChange({ options: question.options.map((o, j) => (j === i ? value : o)) });
  const removeOption = (i: number) => {
    const options = question.options.filter((_, j) => j !== i);
    const correctIndex = i === question.correctIndex ? 0 : i < question.correctIndex ? question.correctIndex - 1 : question.correctIndex;
    onChange({ options, correctIndex });
  };

  return (
    <div className="space-y-2.5">
      <textarea className={`${builderInput} min-h-14 resize-y font-medium`} value={question.statement}
                placeholder="Escreva a pergunta" onChange={(e) => onChange({ statement: e.target.value })} />

      {isQuiz ? (
        <div className="space-y-1.5">
          <div className="text-[11px] text-[#6B7280]">Alternativas — clique no círculo para marcar a correta</div>
          {question.options.map((option, i) => {
            const correct = question.correctIndex === i;
            return (
              <div key={i} className={`flex items-center gap-2 rounded-xl border px-2 py-1 transition-colors ${correct ? 'border-[#22C55E] bg-[#F0FDF4]' : 'border-gray-100 bg-[#F8FAFC]'}`}>
                <button type="button" onClick={() => onChange({ correctIndex: i })}
                        aria-label={`Marcar alternativa ${i + 1} como correta`} aria-pressed={correct}
                        className={correct ? 'text-[#22C55E]' : 'text-[#D1D5DB] hover:text-[#22C55E]'}>
                  {correct ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                </button>
                <input className="flex-1 min-w-0 bg-transparent text-sm py-1.5 focus:outline-none" value={option}
                       placeholder={`Alternativa ${String.fromCharCode(65 + i)}`} onChange={(e) => setOption(i, e.target.value)} />
                {correct && <span className="hidden sm:inline text-[10px] font-bold uppercase text-[#16A34A]">Correta</span>}
                <button type="button" aria-label="Remover alternativa" disabled={question.options.length <= 2}
                        onClick={() => removeOption(i)} className="p-1 text-[#9CA3AF] hover:text-[#EF4444] disabled:opacity-30">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
          {question.options.length < 10 && (
            <button type="button" onClick={() => onChange({ options: [...question.options, ''] })}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F59E0B] px-1 py-1">
              <Plus className="w-3.5 h-3.5" /> Adicionar alternativa
            </button>
          )}
        </div>
      ) : (
        <div>
          <label className="block text-[11px] text-[#6B7280] mb-1">Resposta esperada (comparada sem diferenciar maiúsculas, acentos e pontuação final)</label>
          <input className={`${builderInput} border-[#BBF7D0] bg-[#F0FDF4]`} value={question.answer}
                 placeholder="Resposta correta" onChange={(e) => onChange({ answer: e.target.value })} />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-2 items-start">
        <input className={builderInput} value={question.explanation} placeholder="Explicação mostrada depois de responder (opcional)"
               onChange={(e) => onChange({ explanation: e.target.value })} />
        <label className="sm:hidden flex items-center gap-2 text-xs text-[#6B7280]">
          Pontos
          <input type="number" min={0} max={1000} value={question.points}
                 onChange={(e) => onChange({ points: Math.max(0, Number(e.target.value) || 0) })}
                 className="w-20 px-2 py-1.5 text-sm border border-gray-200 rounded-lg" />
        </label>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Jogo do Wordwall                                                     */
/* ------------------------------------------------------------------ */

function WordwallEditor({ draft, set }: { draft: ContentDraft; set: (patch: Partial<ContentDraft>) => void }) {
  const link = parseWordwall(draft.gameUrl);
  const invalid = draft.gameUrl.trim() !== '' && !link;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="space-y-3 min-w-0">
        <div className="rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] p-3 text-xs text-[#9A3412] space-y-1.5">
          <div className="font-semibold text-[#C2410C]">Como pegar o código no Wordwall</div>
          <ol className="list-decimal pl-4 space-y-0.5">
            <li>Abra a atividade no Wordwall (sua ou da comunidade) e clique em <strong>Compartilhar</strong>.</li>
            <li>Clique no ícone <strong>&lt;/&gt;</strong> (incorporar) e escolha <strong>IFrame</strong>.</li>
            <li>Copie o código e cole abaixo. A atividade precisa estar pública.</li>
          </ol>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B7280] mb-1">Código de incorporação ou link do Wordwall</label>
          <textarea
            className={`${builderInput} min-h-24 resize-y font-mono text-xs ${invalid ? 'border-[#EF4444] focus:border-[#EF4444]' : ''}`}
            value={draft.gameUrl}
            spellCheck={false}
            placeholder={'<iframe src="https://wordwall.net/embed/..." ...></iframe>'}
            onChange={(e) => set({ gameUrl: e.target.value })}
          />
          {invalid && <p className="text-[11px] text-[#EF4444] mt-1">Isso não parece um código ou link do wordwall.net.</p>}
          {link && !link.embed && (
            <p className="text-[11px] text-[#B45309] mt-1">
              Este é um link comum: o aluno vai abrir o jogo em outra aba. Para o jogo aparecer dentro da página, cole o código <strong>IFrame</strong>.
            </p>
          )}
          {link?.embed && <p className="text-[11px] text-[#16A34A] mt-1">Código reconhecido — o jogo aparece dentro da página.</p>}
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B7280] mb-1">Instruções (opcional)</label>
          <textarea className={`${builderInput} min-h-16 resize-y`} value={draft.text}
                    placeholder="Ex.: Jogue até acertar tudo e depois marque como concluído."
                    onChange={(e) => set({ text: e.target.value })} />
        </div>
      </div>
      <WordwallGame url={draft.gameUrl} title={draft.title || 'Prévia do jogo'} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Leitura (PDF)                                                        */
/* ------------------------------------------------------------------ */

function ReadingEditor({ draft, set, contentId, attachments, onAttachmentsChange }: {
  draft: ContentDraft;
  set: (patch: Partial<ContentDraft>) => void;
  contentId?: string;
  attachments: AttachmentDTO[];
  onAttachmentsChange?: (attachments: AttachmentDTO[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pdfs = attachments.filter(isPdf);

  const pickLocal = (files: FileList | null) => {
    const accepted = Array.from(files ?? []).filter((file) => {
      if (!file.name.toLowerCase().endsWith('.pdf')) { toast.error(`"${file.name}" não é um PDF.`); return false; }
      if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) { toast.error(`"${file.name}" é maior que ${MAX_FILE_SIZE_MB} MB.`); return false; }
      return true;
    });
    if (accepted.length) set({ pendingFiles: [...draft.pendingFiles, ...accepted] });
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-semibold text-[#6B7280] mb-1">Orientações de leitura (opcional)</label>
        <textarea className={`${builderInput} min-h-16 resize-y`} value={draft.text}
                  placeholder="Ex.: Leia as páginas 1 a 3 e sublinhe os verbos no passado."
                  onChange={(e) => set({ text: e.target.value })} />
      </div>

      <div className="rounded-2xl border-2 border-dashed border-[#FECACA] bg-[#FEF2F2]/50 p-4 sm:p-5 text-center space-y-3">
        <div className="w-11 h-11 rounded-xl bg-white mx-auto flex items-center justify-center shadow-sm">
          <FileUp className="w-5 h-5 text-[#EF4444]" />
        </div>
        <div className="text-sm font-semibold text-[#111827]">PDF da leitura</div>
        <div className="text-xs text-[#6B7280]">Até {MAX_FILE_SIZE_MB} MB. O aluno lê direto na plataforma.</div>
        {contentId ? (
          <FileUploadButton uploadPath={`/lessons/content/${contentId}/files`} label="Enviar PDF"
                            onUploaded={(a) => onAttachmentsChange?.([...attachments, a])} />
        ) : (
          <>
            <input ref={inputRef} type="file" accept=".pdf,application/pdf" multiple className="hidden"
                   onChange={(e) => pickLocal(e.target.files)} />
            <button type="button" onClick={() => inputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs border border-gray-200 bg-white text-[#374151] hover:border-[#EF4444] hover:text-[#EF4444]">
              <FileUp className="w-3.5 h-3.5" /> Escolher PDF
            </button>
          </>
        )}
      </div>

      {draft.pendingFiles.length > 0 && (
        <ul className="space-y-1.5">
          {draft.pendingFiles.map((file, i) => (
            <li key={`${file.name}-${i}`} className="flex items-center gap-2 bg-white border border-gray-100 rounded-xl px-3 py-2 text-sm">
              <FileUp className="w-4 h-4 text-[#EF4444]" />
              <span className="flex-1 min-w-0 truncate">{file.name}</span>
              <span className="text-xs text-[#9CA3AF]">{formatFileSize(file.size)} · enviado ao salvar</span>
              <button type="button" aria-label="Remover" onClick={() => set({ pendingFiles: draft.pendingFiles.filter((_, j) => j !== i) })}
                      className="text-[#9CA3AF] hover:text-[#EF4444]"><X className="w-4 h-4" /></button>
            </li>
          ))}
        </ul>
      )}

      <AttachmentList attachments={attachments} canDelete
                      onDeleted={(id) => onAttachmentsChange?.(attachments.filter((a) => a.id !== id))} />
      {contentId && pdfs.length === 0 && attachments.length > 0 && (
        <p className="text-xs text-[#B45309]">Nenhum anexo é PDF — o aluno verá apenas a lista de arquivos.</p>
      )}
    </div>
  );
}
