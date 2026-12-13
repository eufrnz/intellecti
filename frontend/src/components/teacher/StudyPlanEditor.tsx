import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, Reorder, useDragControls } from 'motion/react';
import {
  X, Save, Trash2, Plus, Loader2, HelpCircle, ChevronDown, ChevronUp, CheckCircle, GripVertical, ArrowUp, ArrowDown,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  addContentToDay, addDayToStudyPlan, deleteContent, deleteDay, deleteQuestion, fetchStudyPlanById,
  saveQuestion, updateContent, updateDay, updateStudyPlan, uploadPendingFiles, type StudyPlanResponse,
} from '../../services/lessonService';
import type { AttachmentDTO } from '../../services/fileService';
import { AttachmentList, AttachmentsHeader, FileUploadButton } from '../shared/Attachments';
import {
  CONTENT_KIND_STYLE, draftFromContent, draftToPayload, kindOf, newDraft, newId, parseBlocks, validateDraft,
  type ContentDraft, type ContentKind,
} from '../shared/content/contentModel';
import { isPdf } from '../shared/content/contentModel';
import { LessonBlocksView, PdfReader, QuestionsAnswerKey, WordwallGame, YouTubeEmbed } from '../shared/content/ContentViews';
import { ContentBuilder, ContentKindPicker } from './content/ContentBuilder';
import { useDragAutoScroll } from '../shared/content/useDragAutoScroll';
import { confirmAction } from '../shared/confirm';

type Plan = StudyPlanResponse;
type Day = NonNullable<Plan['days']>[number];
type Content = NonNullable<Day['contents']>[number];
type Run = (action: () => Promise<unknown>, success: string) => Promise<boolean>;

interface StudyPlanEditorProps {
  planId: string;
  readOnly?: boolean;
  onClose: () => void;
  onChanged: () => void;
}

const inputClass =
  'w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-[#1E88E5] focus:ring-2 focus:ring-[#1E88E5]/10';

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function sortContents(contents: Content[]) {
  return [...contents].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
}

export function StudyPlanEditor({ planId, readOnly = false, onClose, onChanged }: StudyPlanEditorProps) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('DRAFT');
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  const load = useCallback(async () => {
    try {
      const data = await fetchStudyPlanById(planId);
      setPlan(data);
      setTitle(data.title ?? '');
      setDescription(data.description ?? '');
      setStatus(data.studyPlanStatus ?? 'DRAFT');
      setExpandedDay((current) => current ?? data.days?.[0]?.id ?? null);
    } catch (error) {
      toast.error(errorMessage(error, 'Erro ao carregar o plano.'));
      onCloseRef.current();
    } finally {
      setLoading(false);
    }
  }, [planId]);

  useEffect(() => {
    // Carregamento inicial: o setState só acontece depois do await (assíncrono), não durante o efeito.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const run: Run = async (action, success) => {
    setSaving(true);
    try {
      await action();
      if (success) toast.success(success);
      await load();
      onChanged();
      return true;
    } catch (error) {
      toast.error(errorMessage(error, 'Não foi possível salvar.'));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const savePlan = (nextStatus = status) =>
    run(() => updateStudyPlan(planId, { title, description, studyPlanStatus: nextStatus }),
      nextStatus === 'PUBLISHED' && status !== 'PUBLISHED' ? 'Plano publicado!' : 'Plano salvo!');

  const addDay = () => {
    const nextNumber = (plan?.days?.reduce((max, d) => Math.max(max, d.number ?? 0), 0) ?? 0) + 1;
    return run(() => addDayToStudyPlan(planId, { number: nextNumber, title: `Dia ${nextNumber}`, description: '' }),
      'Dia adicionado.');
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-stretch sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#F8FAFC] w-full max-w-4xl sm:rounded-2xl shadow-2xl flex flex-col h-[100dvh] sm:h-auto sm:max-h-[92vh]"
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4 bg-white border-b border-gray-100 sm:rounded-t-2xl">
          <div className="min-w-0">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#1E88E5]">
              {readOnly ? 'Visualizar plano' : 'Editar plano'}
            </div>
            <h2 className="text-lg font-bold text-[#111827] truncate">{plan?.title ?? 'Carregando...'}</h2>
          </div>
          <button onClick={onClose} className="text-[#6B7280] hover:text-[#111827] p-1" aria-label="Fechar">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading || !plan ? (
          <div className="flex-1 flex items-center justify-center p-12 text-[#6B7280]">
            <Loader2 className="w-6 h-6 animate-spin text-[#1E88E5]" />
          </div>
        ) : (
          <motion.div layoutScroll className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-5 space-y-4">
            <section className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-100 space-y-3">
              <label className="block text-xs font-semibold text-[#6B7280]">Título</label>
              <input className={inputClass} value={title} disabled={readOnly} onChange={(e) => setTitle(e.target.value)} />
              <label className="block text-xs font-semibold text-[#6B7280]">Descrição</label>
              <textarea className={`${inputClass} min-h-20`} value={description} disabled={readOnly}
                        onChange={(e) => setDescription(e.target.value)} />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${status === 'PUBLISHED' ? 'bg-[#F0FDF4] text-[#16A34A]' : 'bg-gray-100 text-[#6B7280]'}`}>
                  {status === 'PUBLISHED' ? 'Publicado' : 'Rascunho'}
                </span>
                {!readOnly && (
                  <div className="ml-auto flex flex-wrap gap-2">
                    {status === 'PUBLISHED' ? (
                      <button disabled={saving} onClick={() => savePlan('DRAFT')}
                              className="px-3 py-2 rounded-xl text-xs border border-gray-200 text-[#6B7280] hover:bg-gray-50">
                        Voltar para rascunho
                      </button>
                    ) : (
                      <button disabled={saving} onClick={() => savePlan('PUBLISHED')}
                              className="px-3 py-2 rounded-xl text-xs bg-[#22C55E] text-white font-semibold hover:bg-[#16A34A] flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5" /> Publicar
                      </button>
                    )}
                    <button disabled={saving || !title.trim()} onClick={() => savePlan()}
                            className="px-3 py-2 rounded-xl text-xs bg-[#1E88E5] text-white font-semibold hover:bg-blue-600 flex items-center gap-1.5 disabled:opacity-50">
                      {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Salvar
                    </button>
                  </div>
                )}
              </div>
            </section>

            {(plan.days ?? []).map((day) => (
              <DayEditor
                key={day.id}
                day={day}
                readOnly={readOnly}
                saving={saving}
                expanded={expandedDay === day.id}
                onToggle={() => setExpandedDay(expandedDay === day.id ? null : day.id)}
                run={run}
              />
            ))}

            {(plan.days ?? []).length === 0 && (
              <div className="text-center text-sm text-[#6B7280] bg-white border border-dashed border-gray-200 rounded-2xl p-6">
                Este plano ainda não tem dias.
              </div>
            )}

            {!readOnly && (
              <button disabled={saving} onClick={addDay}
                      className="w-full py-3 rounded-2xl border-2 border-dashed border-gray-200 text-sm text-[#1E88E5] font-semibold hover:border-[#1E88E5] hover:bg-[#EFF6FF] flex items-center justify-center gap-2">
                <Plus className="w-4 h-4" /> Adicionar dia
              </button>
            )}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dia                                                                  */
/* ------------------------------------------------------------------ */

interface DayEditorProps {
  day: Day;
  readOnly: boolean;
  saving: boolean;
  expanded: boolean;
  onToggle: () => void;
  run: Run;
}

function DayEditor({ day, readOnly, saving, expanded, onToggle, run }: DayEditorProps) {
  const [number, setNumber] = useState(day.number ?? 1);
  const [title, setTitle] = useState(day.title ?? '');
  const [description, setDescription] = useState(day.description ?? '');
  const [newDrafts, setNewDrafts] = useState<Array<{ key: string; draft: ContentDraft }>>([]);
  const [picking, setPicking] = useState(false);
  const contents = useMemo(() => sortContents(day.contents ?? []), [day.contents]);
  const [order, setOrder] = useState<string[]>(() => contents.map((c) => c.id));
  const [orderSource, setOrderSource] = useState(contents);
  const byId = useMemo(() => new Map(contents.map((c) => [c.id, c])), [contents]);

  // Depois de recarregar o plano, a ordem local volta a seguir o servidor.
  if (orderSource !== contents) {
    setOrderSource(contents);
    setOrder(contents.map((c) => c.id));
  }

  const nextOrder = contents.reduce((max, c) => Math.max(max, c.orderIndex ?? 0), 0) + 1;

  /** Grava a nova ordem: só os conteúdos que mudaram de posição. */
  const persistOrder = (ids: string[]) => {
    const changed = ids
      .map((id, index) => ({ content: byId.get(id)!, orderIndex: index + 1 }))
      .filter(({ content, orderIndex }) => content && content.orderIndex !== orderIndex);
    if (changed.length === 0) return;
    void run(async () => {
      for (const { content, orderIndex } of changed) {
        await updateContent(content.id, draftToPayload(draftFromContent(content), orderIndex));
      }
    }, 'Ordem atualizada.');
  };

  const moveContent = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
    persistOrder(next);
  };

  return (
    <section className="bg-white rounded-2xl border border-gray-100">
      <button onClick={onToggle} className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-4 text-left hover:bg-gray-50 rounded-2xl">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm text-white font-bold flex-shrink-0"
               style={{ background: 'linear-gradient(135deg, #1E88E5, #42A5F5)' }}>
            {day.number}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#111827] truncate">{day.title}</div>
            <div className="text-xs text-[#6B7280]">{contents.length} {contents.length === 1 ? 'conteúdo' : 'conteúdos'}</div>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-[#6B7280]" /> : <ChevronDown className="w-4 h-4 text-[#6B7280]" />}
      </button>

      {expanded && (
        <div className="px-3 sm:px-5 pb-5 space-y-3 border-t border-gray-100 pt-4">
          {!readOnly && (
            <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-2">
              <input type="number" min={1} className={inputClass} value={number} onChange={(e) => setNumber(Number(e.target.value))} aria-label="Número do dia" />
              <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título do dia" />
              <textarea className={`${inputClass} col-span-2 min-h-16`} value={description}
                        onChange={(e) => setDescription(e.target.value)} placeholder="Descrição do dia" />
              <div className="col-span-2 flex flex-wrap justify-end gap-2">
                <button disabled={saving} onClick={async () => {
                          const ok = await confirmAction({ title: 'Remover este dia?', description: 'O dia e todos os conteúdos dele serão removidos do plano.', confirmLabel: 'Remover dia' });
                          if (ok) void run(() => deleteDay(day.id), 'Dia removido.');
                        }}
                        className="px-3 py-2 rounded-xl text-xs border border-gray-200 text-[#EF4444] hover:bg-[#FEF2F2] flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5" /> Remover dia
                </button>
                <button disabled={saving || !title.trim()} onClick={() => run(() => updateDay(day.id, { number, title, description }), 'Dia salvo.')}
                        className="px-3 py-2 rounded-xl text-xs bg-[#1E88E5] text-white font-semibold flex items-center gap-1.5 disabled:opacity-50">
                  <Save className="w-3.5 h-3.5" /> Salvar dia
                </button>
              </div>
            </div>
          )}
          {readOnly && day.description && <p className="text-sm text-[#6B7280]">{day.description}</p>}

          {readOnly ? (
            contents.map((content) => <ContentReadOnly key={content.id} content={content} />)
          ) : (
            <Reorder.Group axis="y" values={order} onReorder={setOrder} className="space-y-2">
              {order.map((id, index) => {
                const content = byId.get(id);
                if (!content) return null;
                return (
                  <ContentEditor
                    key={id}
                    content={content}
                    position={index + 1}
                    saving={saving}
                    run={run}
                    canUp={index > 0}
                    canDown={index < order.length - 1}
                    onUp={() => moveContent(index, -1)}
                    onDown={() => moveContent(index, 1)}
                    onDragEnd={() => persistOrder(order)}
                  />
                );
              })}
            </Reorder.Group>
          )}

          {!readOnly && newDrafts.map(({ key, draft }, i) => (
            <NewContentEditor
              key={key}
              draft={draft}
              saving={saving}
              onChange={(next) => setNewDrafts((list) => list.map((d) => (d.key === key ? { ...d, draft: next } : d)))}
              onCancel={() => setNewDrafts((list) => list.filter((d) => d.key !== key))}
              onSave={async () => {
                const ok = await run(async () => {
                  const id = await addContentToDay(day.id, draftToPayload(draft, nextOrder + i));
                  await uploadPendingFiles(id, draft.pendingFiles);
                }, 'Conteúdo adicionado.');
                if (ok) setNewDrafts((list) => list.filter((d) => d.key !== key));
              }}
            />
          ))}

          {!readOnly && (picking ? (
            <div className="rounded-2xl border border-dashed border-[#1E88E5]/40 bg-[#EFF6FF]/40 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#374151]">Que tipo de conteúdo?</span>
                <button onClick={() => setPicking(false)} className="text-[#6B7280] hover:text-[#111827]" aria-label="Cancelar"><X className="w-4 h-4" /></button>
              </div>
              <ContentKindPicker onPick={(kind: ContentKind) => {
                setNewDrafts((list) => [...list, { key: newId(), draft: newDraft(kind) }]);
                setPicking(false);
              }} />
            </div>
          ) : (
            <button disabled={saving} onClick={() => setPicking(true)}
                    className="w-full py-2.5 rounded-xl border border-dashed border-gray-300 text-xs text-[#1E88E5] font-semibold hover:bg-[#EFF6FF] flex items-center justify-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Adicionar conteúdo
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Conteúdo                                                             */
/* ------------------------------------------------------------------ */

function KindBadge({ kind }: { kind: ContentKind }) {
  const style = CONTENT_KIND_STYLE[kind];
  const Icon = style.icon;
  return (
    <span className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: style.bg }}>
      <Icon className="w-4 h-4" style={{ color: style.color }} />
    </span>
  );
}

interface ContentEditorProps {
  content: Content;
  position: number;
  saving: boolean;
  run: Run;
  canUp: boolean;
  canDown: boolean;
  onUp: () => void;
  onDown: () => void;
  onDragEnd: () => void;
}

function ContentEditor({ content, position, saving, run, canUp, canDown, onUp, onDown, onDragEnd }: ContentEditorProps) {
  const controls = useDragControls();
  const autoScroll = useDragAutoScroll();
  const [open, setOpen] = useState(false);
  const [initialDraft] = useState<ContentDraft>(() => draftFromContent(content));
  const [draft, setDraft] = useState<ContentDraft>(initialDraft);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(draftToPayload(initialDraft, 0)));
  const [attachments, setAttachments] = useState<AttachmentDTO[]>(content.attachments ?? []);
  const question = content.question ?? null;
  const [showQuestion, setShowQuestion] = useState(false);
  const [statement, setStatement] = useState(question?.statement ?? '');
  const [answer, setAnswer] = useState(question?.correctAnswer ?? '');
  const [explanation, setExplanation] = useState(question?.explanation ?? '');
  const [points, setPoints] = useState(question?.points ?? 10);

  const dirty = JSON.stringify(draftToPayload(draft, 0)) !== savedSnapshot;
  const style = CONTENT_KIND_STYLE[draft.type];
  const supportsLegacyQuestion = draft.type !== 'QUIZ' && draft.type !== 'EXERCISE';

  const save = async () => {
    const problem = validateDraft(draft);
    if (problem) { toast.error(problem); return; }
    const ok = await run(() => updateContent(content.id, draftToPayload(draft, content.orderIndex ?? position)), 'Conteúdo salvo.');
    if (ok) setSavedSnapshot(JSON.stringify(draftToPayload(draft, 0)));
  };

  return (
    <Reorder.Item value={content.id} layout="position" dragListener={false} dragControls={controls}
                  onDragStart={autoScroll.start} onDrag={autoScroll.move}
                  onDragEnd={() => { autoScroll.stop(); onDragEnd(); }}
                  className="bg-[#F8FAFC] rounded-2xl border border-gray-100"
                  whileDrag={{ scale: 1.01, boxShadow: '0 12px 32px rgba(17,24,39,0.15)', zIndex: 10 }}>
      <div className="flex items-center gap-2 px-2 sm:px-3 py-2.5">
        <button type="button" aria-label="Arrastar para reordenar" title="Arraste para mudar a ordem"
                onPointerDown={(e) => { e.preventDefault(); controls.start(e); }}
                className="touch-none cursor-grab active:cursor-grabbing p-1 rounded-lg text-[#9CA3AF] hover:text-[#374151] hover:bg-white">
          <GripVertical className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-2.5 flex-1 min-w-0 text-left">
          <KindBadge kind={draft.type} />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#111827] truncate">{position}. {draft.title || 'Sem título'}</div>
            <div className="text-xs flex items-center gap-1.5" style={{ color: style.color }}>
              {style.label}
              {dirty && <span className="text-[#B45309]">· alterações não salvas</span>}
            </div>
          </div>
        </button>
        <div className="flex items-center">
          <button type="button" aria-label="Subir" disabled={!canUp || saving} onClick={onUp}
                  className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#1E88E5] disabled:opacity-30"><ArrowUp className="w-3.5 h-3.5" /></button>
          <button type="button" aria-label="Descer" disabled={!canDown || saving} onClick={onDown}
                  className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#1E88E5] disabled:opacity-30"><ArrowDown className="w-3.5 h-3.5" /></button>
          <button type="button" aria-label={open ? 'Recolher' : 'Expandir'} onClick={() => setOpen(!open)}
                  className="p-1.5 rounded-lg text-[#6B7280]">
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="px-3 sm:px-4 pb-4 pt-1 space-y-3 border-t border-gray-100">
          <div className="pt-3">
            <ContentBuilder draft={draft} onChange={setDraft} contentId={content.id}
                            attachments={attachments} onAttachmentsChange={setAttachments} />
          </div>

          {draft.type !== 'READING' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <AttachmentsHeader count={attachments.length} />
                <FileUploadButton uploadPath={`/lessons/content/${content.id}/files`}
                                  onUploaded={(a) => setAttachments((list) => [...list, a])} />
              </div>
              <AttachmentList attachments={attachments} canDelete
                              onDeleted={(id) => setAttachments((list) => list.filter((a) => a.id !== id))} />
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            {supportsLegacyQuestion && (
              <button onClick={() => setShowQuestion(!showQuestion)}
                      className="mr-auto px-3 py-2 rounded-xl text-xs border border-[#FDE68A] text-[#B45309] bg-[#FFFBEB] flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" /> {question ? 'Questão de fixação' : 'Adicionar questão'}
              </button>
            )}
            <button disabled={saving} onClick={async () => {
                      const ok = await confirmAction({ title: 'Remover este conteúdo?', description: 'O conteúdo e a questão de fixação dele saem do plano.', confirmLabel: 'Remover' });
                      if (ok) void run(() => deleteContent(content.id), 'Conteúdo removido.');
                    }}
                    className="px-3 py-2 rounded-xl text-xs border border-gray-200 text-[#EF4444] hover:bg-[#FEF2F2]" aria-label="Remover conteúdo">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button disabled={saving || !dirty} onClick={save}
                    className="px-4 py-2 rounded-xl text-xs bg-[#1E88E5] text-white font-semibold flex items-center gap-1.5 disabled:opacity-50">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Salvar
            </button>
          </div>

          {supportsLegacyQuestion && showQuestion && (
            <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-3 space-y-2">
              <input className={inputClass} value={statement} onChange={(e) => setStatement(e.target.value)} placeholder="Pergunta" />
              <div className="grid grid-cols-[minmax(0,1fr)_90px] gap-2">
                <input className={inputClass} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Resposta correta" />
                <input type="number" min={0} className={inputClass} value={points} onChange={(e) => setPoints(Number(e.target.value))} title="Pontos" />
              </div>
              <textarea className={`${inputClass} min-h-14`} value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Explicação (mostrada após a resposta)" />
              <div className="flex justify-end gap-2">
                {question && (
                  <button disabled={saving} onClick={() => run(() => deleteQuestion(content.id), 'Questão removida.')}
                          className="px-3 py-2 rounded-xl text-xs border border-gray-200 text-[#EF4444] bg-white">Remover questão</button>
                )}
                <button disabled={saving || !statement.trim() || !answer.trim()}
                        onClick={() => run(() => saveQuestion(content.id, { statement, correctAnswer: answer, explanation, points }), 'Questão salva.')}
                        className="px-3 py-2 rounded-xl text-xs bg-[#F59E0B] text-white font-semibold disabled:opacity-50">Salvar questão</button>
              </div>
            </div>
          )}
        </div>
      )}
    </Reorder.Item>
  );
}

function NewContentEditor({ draft, saving, onChange, onCancel, onSave }: {
  draft: ContentDraft; saving: boolean; onChange: (draft: ContentDraft) => void; onCancel: () => void; onSave: () => void;
}) {
  const save = () => {
    const problem = validateDraft(draft);
    if (problem) { toast.error(problem); return; }
    onSave();
  };
  return (
    <div className="bg-white rounded-2xl border-2 border-[#1E88E5]/30 p-3 sm:p-4 space-y-3">
      <div className="flex items-center gap-2">
        <KindBadge kind={draft.type} />
        <span className="text-sm font-semibold text-[#111827]">Novo conteúdo</span>
        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#FFFBEB] text-[#B45309]">não salvo</span>
      </div>
      <ContentBuilder draft={draft} onChange={onChange} />
      <div className="flex justify-end gap-2">
        <button onClick={onCancel} className="px-3 py-2 rounded-xl text-xs border border-gray-200 text-[#6B7280] hover:bg-gray-50">Descartar</button>
        <button disabled={saving} onClick={save}
                className="px-4 py-2 rounded-xl text-xs bg-[#1E88E5] text-white font-semibold flex items-center gap-1.5 disabled:opacity-50">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Salvar conteúdo
        </button>
      </div>
    </div>
  );
}

/** Visualização (somente leitura) para o professor, com gabarito. */
function ContentReadOnly({ content }: { content: Content }) {
  const kind = kindOf(content.type);
  const style = CONTENT_KIND_STYLE[kind];
  const attachments = content.attachments ?? [];
  const blocks = parseBlocks(content.blocks);
  const pdf = kind === 'READING' ? attachments.find(isPdf) : undefined;
  const question = content.question;

  return (
    <div className="bg-[#F8FAFC] rounded-2xl p-3 sm:p-4 border border-gray-100 space-y-3">
      <div className="flex items-center gap-2.5">
        <KindBadge kind={kind} />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[#111827] truncate">{content.orderIndex}. {content.title}</div>
          <div className="text-xs" style={{ color: style.color }}>{style.label}</div>
        </div>
      </div>
      {kind === 'LESSON' && blocks.length > 0
        ? <LessonBlocksView blocks={blocks} />
        : content.content && <p className="text-sm text-[#374151] whitespace-pre-wrap">{content.content}</p>}
      {kind === 'VIDEO' && <YouTubeEmbed url={content.videoUrl} title={content.title ?? 'Vídeo'} />}
      {kind === 'WORDWALL' && <WordwallGame url={content.externalUrl} title={content.title ?? 'Jogo'} />}
      {(kind === 'QUIZ' || kind === 'EXERCISE') && <QuestionsAnswerKey questions={content.questions ?? []} />}
      {pdf && <PdfReader attachment={pdf} />}
      {attachments.length > 0 && (
        <div className="space-y-1.5">
          <AttachmentsHeader count={attachments.length} />
          <AttachmentList attachments={attachments} />
        </div>
      )}
      {question && (
        <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-3 text-sm">
          <div className="font-semibold text-[#92400E] flex items-center gap-1.5"><HelpCircle className="w-4 h-4" /> {question.statement}</div>
          <div className="text-[#92400E] mt-1">Resposta: <strong>{question.correctAnswer}</strong> · {question.points} pts</div>
          {question.explanation && <div className="text-[#B45309] mt-1">{question.explanation}</div>}
        </div>
      )}
    </div>
  );
}
