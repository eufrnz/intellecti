import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Reorder, useDragControls } from 'motion/react';
import {
  Plus, Edit2, Trash2, Eye, Clock, ChevronDown, ChevronUp,
  CheckCircle, ArrowLeft, ArrowRight, Play, GripVertical,
} from 'lucide-react';
import { toast } from 'sonner';
import type { NavigationProps } from '../../App';
import { 
  addContentToDay, 
  addDayToStudyPlan, 
  createStudyPlan, 
  deleteStudyPlan, 
  fetchStudyPlans,
  uploadPendingFiles,
  type StudyPlanResponse 
} from '../../services/lessonService';
import { StudyPlanEditor } from './StudyPlanEditor';
import { CardGridSkeleton } from '../shared/Skeletons';
import { pillTabClass, plural, primaryButtonClass } from '../shared/activityStyles';
import { ContentBuilder, ContentKindPicker } from './content/ContentBuilder';
import { useDragAutoScroll } from '../shared/content/useDragAutoScroll';
import {
  CONTENT_KIND_STYLE, draftToPayload, newDraft, newId, validateDraft, type ContentDraft, type ContentKind,
} from '../shared/content/contentModel';
import { confirmAction } from '../shared/confirm';

interface WizardContent {
  key: string;
  open: boolean;
  draft: ContentDraft;
}

interface Day {
  id: number;
  number: number;
  title: string;
  description: string;
  content: WizardContent[];
}

// O backend só tem dois estados: PUBLISHED (visível aos alunos) e DRAFT.
const statusColors: Record<'published' | 'draft', {bg: string; text: string; dot: string; label: string}> = {
  published: { bg: '#F0FDF4', text: '#15803D', dot: '#22C55E', label: 'Publicado' },
  draft: { bg: '#F3F4F6', text: '#4B5563', dot: '#9CA3AF', label: 'Rascunho' },
};

type PlanFilter = 'all' | 'published' | 'draft';
const PLAN_FILTERS: { id: PlanFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'published', label: 'Publicados' },
  { id: 'draft', label: 'Rascunhos' },
];

const INITIAL_DAY = { id: 1, number: 1, title: 'Dia 1', description: '', content: [] as WizardContent[] };

export function StudyPlans({ currentView, navigate }: NavigationProps) {
  const [plans, setPlans] = useState<StudyPlanResponse[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [showCreate, setShowCreate] = useState(currentView === 'teacher/create-plan');
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1);
  const [expandedDay, setExpandedDay] = useState<number | null>(1);
  
  // Estado para armazenar o UUID (string) do plano a ser deletado
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editor, setEditor] = useState<{ id: string; readOnly: boolean } | null>(null);
  const [filter, setFilter] = useState<PlanFilter>('all');


  // Create plan form state
  const [planTitle, setPlanTitle] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [planStatus, setPlanStatus] = useState<'draft' | 'active'>('draft');
  const [days, setDays] = useState<Day[]>([INITIAL_DAY]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadPlans = async () => {
    try {
      const data = await fetchStudyPlans();
      setPlans(data);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar os planos de estudo.');
    } finally {
      setLoadingPlans(false);
    }
  };

  useEffect(() => {
    // Carregamento inicial: o setState só acontece depois do await (assíncrono), não durante o efeito.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPlans();
  }, []);

  const addDay = () => {
    const newDay: Day = {
      id: Date.now(),
      number: days.length + 1,
      title: `Dia ${days.length + 1}`,
      description: '',
      content: []
    };
    setDays([...days, newDay]);
  };

  const updateDayContent = (dayId: number, update: (items: WizardContent[]) => WizardContent[]) => {
    setDays((current) => current.map((d) => (d.id === dayId ? { ...d, content: update(d.content) } : d)));
  };

  const addContent = (dayId: number, type: ContentKind) => {
    updateDayContent(dayId, (items) => [
      ...items.map((i) => ({ ...i, open: false })),
      { key: newId(), open: true, draft: newDraft(type) },
    ]);
  };

  const handlePublish = async () => {
    if (!planTitle.trim()) {
      toast.error('Dê um título ao plano.');
      return;
    }

    for (const day of days) {
      for (const [index, item] of day.content.entries()) {
        const problem = validateDraft(item.draft);
        if (problem) {
          toast.error(`${day.title} · conteúdo ${index + 1}: ${problem}`);
          setExpandedDay(day.id);
          updateDayContent(day.id, (items) => items.map((i) => ({ ...i, open: i.key === item.key })));
          return;
        }
      }
    }

    setIsSubmitting(true);

    try {
      const studyPlanId = await createStudyPlan({
        title: planTitle,
        description: planDesc,
        studyPlanStatus: planStatus === 'active' ? 'PUBLISHED' : 'DRAFT',
      });

      for (const day of days) {
        const dayId = await addDayToStudyPlan(studyPlanId, {
          number: day.number,
          title: day.title,
          description: day.description,
        });

        for (const [index, item] of day.content.entries()) {
          const contentId = await addContentToDay(dayId, draftToPayload(item.draft, index + 1));
          await uploadPendingFiles(contentId, item.draft.pendingFiles);
        }
      }

      await loadPlans();
      toast.success(planStatus === 'active' ? 'Plano publicado!' : 'Rascunho salvo.');
      setShowCreate(false);
      setCreateStep(1);
      setPlanTitle('');
      setPlanDesc('');
      setPlanStatus('draft');
      setDays([INITIAL_DAY]);
      navigate('teacher/study-plans');
    } catch (error: unknown) {
      console.error(error);
      toast.error((error instanceof Error && error.message) || 'Não foi possível criar o plano de estudo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Esc fecha a confirmação de exclusão.
  useEffect(() => {
    if (confirmDelete === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !isDeleting) setConfirmDelete(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDelete, isDeleting]);

  // Handler para apagar o plano no backend
  const handleDeletePlan = async () => {
    if (!confirmDelete) return;

    setIsDeleting(true);
    try {
      await deleteStudyPlan(confirmDelete);
      toast.success('Plano de estudos excluído com sucesso!');
      setConfirmDelete(null);
      await loadPlans(); // Recarrega os planos atualizados
    } catch (error: unknown) {
      console.error(error);
      toast.error((error instanceof Error && error.message) || 'Erro ao excluir o plano de estudos.');
    } finally {
      setIsDeleting(false);
    }
  };

  const planStatusOf = (plan: StudyPlanResponse): 'published' | 'draft' =>
    (plan.studyPlanStatus || '').toLowerCase() === 'published' ? 'published' : 'draft';
  const publishedCount = plans.filter((p) => planStatusOf(p) === 'published').length;
  const visiblePlans = filter === 'all' ? plans : plans.filter((p) => planStatusOf(p) === filter);

  if (showCreate) {
    return (
      <div className="p-4 lg:p-6 max-w-3xl mx-auto">
        <button
          onClick={() => { setShowCreate(false); navigate('teacher/study-plans'); }}
          className="flex items-center gap-2 text-[#6B7280] hover:text-[#111827] mb-6 text-sm py-1"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true"/>
          Voltar para planos de estudo
        </button>

        <div className="mb-6">
          <h1 className="text-2xl" style={{fontWeight: 700, color: '#111827'}}>Novo plano de estudo</h1>
          <p className="text-[#6B7280] text-sm mt-1">Defina o plano, organize os dias e adicione o conteúdo de cada um.</p>
        </div>

        {/* Steps */}
        <ol className="flex items-center gap-2 mb-8" aria-label={`Etapa ${createStep} de 3`}>
          {(['1. Informações', '2. Dias', '3. Conteúdo'] as const).map((label, i) => {
            const step = (i + 1) as 1 | 2 | 3;
            const isActive = createStep === step;
            const isDone = createStep > step;
            return (
              <li key={label} className="flex items-center gap-2" aria-current={isActive ? 'step' : undefined}>
                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs transition-colors"
                    style={{
                      background: isDone ? '#22C55E' : isActive ? '#081774' : '#E5E7EB',
                      color: isDone || isActive ? 'white' : '#6B7280',
                      fontWeight: 700
                    }}
                  >
                    {isDone ? <CheckCircle className="w-4 h-4"/> : step}
                  </div>
                  <span className="text-sm hidden sm:block" style={{fontWeight: isActive ? 600 : 400, color: isActive ? '#111827' : '#6B7280'}}>
                    {label}
                  </span>
                </div>
                {i < 2 && <div className="flex-1 h-px min-w-8" style={{background: isDone ? '#22C55E' : '#E5E7EB'}}/>}
              </li>
            );
          })}
        </ol>

        <AnimatePresence mode="wait">
          {/* Step 1: Basic Info */}
          {createStep === 1 && (
            <motion.div key="step1" initial={{opacity:0,x:16}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-16}} transition={{duration:0.2,ease:[0.23,1,0.32,1]}} className="space-y-4">
              <div className="bg-white rounded-2xl p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)] border border-gray-50">
                <h2 className="text-base mb-4" style={{fontWeight: 600, color: '#111827'}}>Informações básicas</h2>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="plan-title" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Título do plano <span aria-hidden="true" className="text-[#B00003]">*</span></label>
                    <input
                      id="plan-title"
                      type="text"
                      required
                      placeholder="Ex.: Present Perfect – Semana 1"
                      value={planTitle}
                      onChange={e => setPlanTitle(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1E88E5]/20 focus:border-[#1E88E5] transition-[border-color,box-shadow]"
                    />
                  </div>
                  <div>
                    <label htmlFor="plan-desc" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Descrição</label>
                    <textarea
                      id="plan-desc"
                      rows={3}
                      placeholder="O que o aluno vai aprender neste plano?"
                      value={planDesc}
                      onChange={e => setPlanDesc(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1E88E5]/20 focus:border-[#1E88E5] transition-[border-color,box-shadow] resize-none"
                    />
                  </div>
                  <div>
                    <div id="plan-status-label" className="block text-sm mb-2" style={{fontWeight: 500, color: '#374151'}}>Status</div>
                    <div className="flex gap-3" role="radiogroup" aria-labelledby="plan-status-label">
                      {(['draft', 'active'] as const).map(s => (
                        <button
                          key={s}
                          type="button"
                          role="radio"
                          aria-checked={planStatus === s}
                          onClick={() => setPlanStatus(s)}
                          className="flex-1 py-2.5 px-2 rounded-xl border-2 text-sm"
                          style={{
                            borderColor: planStatus === s ? '#1E88E5' : '#E5E7EB',
                            background: planStatus === s ? '#EFF6FF' : 'white',
                            color: planStatus === s ? '#1E88E5' : '#6B7280',
                            fontWeight: planStatus === s ? 600 : 400
                          }}
                        >
                          {s === 'draft' ? 'Rascunho' : 'Publicado'}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[#6B7280] mt-2">
                      {planStatus === 'draft' ? 'Só você vê. Publique quando estiver pronto.' : 'O plano fica disponível para ser atribuído aos alunos.'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => planTitle.trim() ? setCreateStep(2) : toast.error('Dê um título ao plano.')}
                  className={`${primaryButtonClass} px-6`}
                >
                  Próximo: dias <ArrowRight className="w-4 h-4" aria-hidden="true"/>
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Days */}
          {createStep === 2 && (
            <motion.div key="step2" initial={{opacity:0,x:16}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-16}} transition={{duration:0.2,ease:[0.23,1,0.32,1]}} className="space-y-4">
              <div className="bg-white rounded-2xl p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)] border border-gray-50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base" style={{fontWeight: 600, color: '#111827'}}>Dias de estudo ({plural(days.length, 'dia', 'dias')})</h2>
                </div>
                <div className="space-y-3">
                  {days.map((day, idx) => (
                    <div key={day.id} className="border border-gray-100 rounded-xl p-4 bg-[#F8FAFC]">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm text-white" style={{background: '#1E88E5', fontWeight: 700}}>
                          {idx + 1}
                        </div>
                        <div className="flex-1">
                          <input
                            type="text"
                            value={day.title}
                            onChange={e => setDays(days.map(d => d.id === day.id ? {...d, title: e.target.value} : d))}
                            className="w-full text-sm bg-transparent border-none outline-none"
                            style={{fontWeight: 600, color: '#111827'}}
                            aria-label={`Título do dia ${idx + 1}`}
                            placeholder="Título do dia"
                          />
                        </div>
                      </div>
                      <input
                        type="text"
                        value={day.description}
                        onChange={e => setDays(days.map(d => d.id === day.id ? {...d, description: e.target.value} : d))}
                        className="w-[calc(100%-2.75rem)] text-xs bg-transparent border-none outline-none text-[#6B7280] ml-11"
                        aria-label={`Descrição do dia ${idx + 1}`}
                        placeholder="Descrição curta (opcional)"
                      />
                    </div>
                  ))}
                </div>
                <button
                  onClick={addDay}
                  className="mt-3 w-full py-3 rounded-xl border-2 border-dashed border-gray-200 text-sm text-[#6B7280] hover:border-[#1E88E5] hover:text-[#1E88E5] transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" aria-hidden="true"/> Adicionar dia
                </button>
              </div>
              <div className="flex justify-between">
                <button type="button" onClick={() => setCreateStep(1)} className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-[#6B7280] hover:bg-gray-50" style={{fontWeight: 500}}>Voltar</button>
                <button
                  type="button"
                  onClick={() => setCreateStep(3)}
                  className={`${primaryButtonClass} px-6`}
                >
                  Próximo: conteúdo <ArrowRight className="w-4 h-4" aria-hidden="true"/>
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Content */}
          {createStep === 3 && (
            <motion.div key="step3" initial={{opacity:0,x:16}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-16}} transition={{duration:0.2,ease:[0.23,1,0.32,1]}} className="space-y-4">
              <div className="bg-white rounded-2xl p-3 sm:p-6 shadow-[0_2px_16px_rgba(0,0,0,0.06)] border border-gray-50">
                <h2 className="text-base mb-1" style={{fontWeight: 600, color: '#111827'}}>Conteúdo de cada dia</h2>
                <p className="text-xs text-[#6B7280] mb-4">Escolha o tipo, preencha e arraste pela alça <GripVertical className="inline w-3 h-3" /> para mudar a ordem.</p>
                <div className="space-y-3">
                  {days.map(day => (
                    <div key={day.id} className="border border-gray-100 rounded-xl">
                      <button
                        type="button"
                        aria-expanded={expandedDay === day.id}
                        onClick={() => setExpandedDay(expandedDay === day.id ? null : day.id)}
                        className="w-full flex items-center gap-3 p-3 sm:p-4 bg-[#F8FAFC] hover:bg-gray-100 transition-colors rounded-xl"
                      >
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs text-white" style={{background: '#1E88E5', fontWeight: 700}}>
                          {day.number}
                        </div>
                        <div className="flex-1 text-left">
                          <div className="text-sm" style={{fontWeight: 600, color: '#111827'}}>{day.title}</div>
                          <div className="text-xs text-[#6B7280]">{plural(day.content.length, 'conteúdo', 'conteúdos')}</div>
                        </div>
                        {expandedDay === day.id ? <ChevronUp className="w-4 h-4 text-[#6B7280]"/> : <ChevronDown className="w-4 h-4 text-[#6B7280]"/>}
                      </button>

                      {expandedDay === day.id && (
                        <div className="p-2 sm:p-4 space-y-3">
                          {day.content.length === 0 && (
                            <div className="text-center text-xs text-[#9CA3AF] py-2">Nenhum conteúdo neste dia ainda.</div>
                          )}
                          <Reorder.Group
                            axis="y"
                            values={day.content.map((i) => i.key)}
                            onReorder={(keys: string[]) => updateDayContent(day.id, (items) =>
                              keys.map((k) => items.find((i) => i.key === k)).filter((i): i is WizardContent => Boolean(i)))}
                            className="space-y-2"
                          >
                            {day.content.map((item, index) => (
                              <WizardContentItem
                                key={item.key}
                                item={item}
                                position={index + 1}
                                onToggle={() => updateDayContent(day.id, (items) => items.map((i) => (i.key === item.key ? { ...i, open: !i.open } : i)))}
                                onChange={(draft) => updateDayContent(day.id, (items) => items.map((i) => (i.key === item.key ? { ...i, draft } : i)))}
                                onRemove={() => updateDayContent(day.id, (items) => items.filter((i) => i.key !== item.key))}
                              />
                            ))}
                          </Reorder.Group>

                          <div>
                            <div className="text-xs mb-2" style={{fontWeight: 500, color: '#6B7280'}}>Adicionar conteúdo:</div>
                            <ContentKindPicker compact onPick={(type) => addContent(day.id, type)} />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-between">
                <button type="button" onClick={() => setCreateStep(2)} className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-[#6B7280] hover:bg-gray-50" style={{fontWeight: 500}}>Voltar</button>
                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-sm bg-[#15803D] hover:bg-[#166534] disabled:opacity-70"
                  style={{fontWeight: 600}}
                >
                  <Play className="w-4 h-4" aria-hidden="true"/>{isSubmitting ? 'Salvando…' : planStatus === 'active' ? 'Publicar plano' : 'Salvar rascunho'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl lg:text-2xl" style={{fontWeight: 700, color: '#111827'}}>Planos de estudo</h1>
          <p className="text-[#6B7280] text-sm mt-0.5">
            {plural(plans.length, 'plano', 'planos')} · {plural(publishedCount, 'publicado', 'publicados')}
          </p>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className={primaryButtonClass}>
          <Plus className="w-4 h-4" aria-hidden="true"/>
          Novo plano
        </button>
      </div>

      {/* Filtros por status (reais: o backend só tem publicado e rascunho) */}
      <div className="flex gap-2 mb-5 overflow-x-auto pb-1" role="tablist" aria-label="Filtrar planos por status">
        {PLAN_FILTERS.map(({ id, label }) => {
          const count = id === 'all' ? plans.length : plans.filter((p) => planStatusOf(p) === id).length;
          return (
            <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)} className={pillTabClass(filter === id)}>
              {label} <span className="tabular-nums opacity-70 font-normal">{count}</span>
            </button>
          );
        })}
      </div>

      {loadingPlans ? <CardGridSkeleton count={3} /> : (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visiblePlans.length === 0 && plans.length > 0 && (
          <div className="md:col-span-2 xl:col-span-3 bg-white rounded-2xl border border-gray-100 p-6 text-center text-sm text-[#6B7280]">
            Nenhum plano {filter === 'published' ? 'publicado' : 'em rascunho'} no momento.
          </div>
        )}
        {visiblePlans.map(plan => {
          const status = planStatusOf(plan);
          const s = statusColors[status];
          const dayCount = plan.days?.length ?? 0;
          return (
            <motion.div
              key={plan.id || plan.title}
              layout
              className="bg-white rounded-2xl p-5 shadow-[0_2px_16px_rgba(0,0,0,0.06)] border border-gray-50 hover:shadow-[0_4px_24px_rgba(0,0,0,0.1)] transition-all group"
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs"
                  style={{background: s.bg, color: s.text, fontWeight: 600}}
                >
                  <div className="w-1.5 h-1.5 rounded-full" style={{background: s.dot}} aria-hidden="true"/>
                  <span>{s.label}</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-[#6B7280]">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true"/>
                  {plural(dayCount, 'dia', 'dias')}
                </div>
              </div>

              <h3 className="text-base mb-1.5" style={{fontWeight: 700, color: '#111827'}}>{plan.title || 'Plano sem título'}</h3>
              <p className="text-sm text-[#6B7280] mb-4 line-clamp-2">{plan.description || 'Sem descrição.'}</p>

              <div className="mb-4 text-xs text-[#6B7280]">
                {plural((plan.days ?? []).reduce((total, d) => total + (d.contents?.length ?? 0), 0), 'conteúdo', 'conteúdos')} ·{' '}
                {plural((plan.days ?? []).reduce((total, d) => total + (d.contents ?? []).filter((c) => c.question).length, 0), 'questão de fixação', 'questões de fixação')}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditor({ id: plan.id, readOnly: true })}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs border border-gray-200 hover:bg-gray-50 transition-colors"
                  style={{color: '#4B5563', fontWeight: 500}}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true"/> Ver
                </button>
                <button
                  type="button"
                  onClick={() => setEditor({ id: plan.id, readOnly: false })}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs border border-gray-200 hover:bg-gray-50 transition-colors"
                  style={{color: '#1565C0', fontWeight: 600}}
                >
                  <Edit2 className="w-3.5 h-3.5" aria-hidden="true"/> Editar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(plan.id)}
                  className="w-10 h-10 flex items-center justify-center rounded-xl border border-gray-200 text-[#6B7280] hover:text-[#B00003] hover:bg-[#FEF2F2] hover:border-[#EF4444] transition-colors"
                  aria-label={`Excluir o plano ${plan.title}`}
                  title="Excluir plano"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true"/>
                </button>
              </div>
            </motion.div>
          );
        })}

        {/* Empty create card */}
        {filter !== 'published' && (
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="bg-white rounded-2xl p-5 border-2 border-dashed border-gray-200 hover:border-[#1E88E5] hover:bg-[#EFF6FF] transition-colors flex flex-col items-center justify-center gap-3 min-h-48 group"
        >
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{background: '#EFF6FF'}}>
            <Plus className="w-6 h-6 text-[#1E88E5]" aria-hidden="true"/>
          </div>
          <div className="text-center">
            <div className="text-sm" style={{fontWeight: 600, color: '#1565C0'}}>{plans.length === 0 ? 'Criar o primeiro plano' : 'Criar novo plano'}</div>
            <div className="text-xs text-[#6B7280] mt-0.5">Dias, conteúdos e questões de fixação</div>
          </div>
        </button>
        )}
      </div>
      )}

      {editor && (
        <StudyPlanEditor
          planId={editor.id}
          readOnly={editor.readOnly}
          onClose={() => setEditor(null)}
          onChanged={() => void loadPlans()}
        />
      )}

      {/* Delete confirmation dialog */}
      <AnimatePresence>
        {confirmDelete !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
            onClick={() => setConfirmDelete(null)}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-plan-title"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.97, opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4" style={{background: '#FEF2F2'}}>
                <Trash2 className="w-6 h-6 text-[#EF4444]"/>
              </div>
              <h3 id="delete-plan-title" className="text-lg text-center mb-2" style={{fontWeight: 700, color: '#111827'}}>Excluir este plano de estudo?</h3>
              <p className="text-sm text-[#6B7280] text-center mb-6">Esta ação não pode ser desfeita. Os dias, conteúdos e o progresso ligados a este plano serão removidos.</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setConfirmDelete(null)} 
                  disabled={isDeleting}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm disabled:opacity-50" 
                  style={{fontWeight: 500, color: '#6B7280'}}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleDeletePlan}
                  disabled={isDeleting}
                  className="flex-1 py-2.5 rounded-xl text-sm text-white flex items-center justify-center gap-2 disabled:opacity-50 bg-[#DC2626] hover:bg-[#B00003]"
                  style={{fontWeight: 600}}
                >
                  {isDeleting ? (
                    <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" /> Excluindo…</>
                  ) : (
                    'Excluir'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
function WizardContentItem({ item, position, onToggle, onChange, onRemove }: {
  item: WizardContent;
  position: number;
  onToggle: () => void;
  onChange: (draft: ContentDraft) => void;
  onRemove: () => void;
}) {
  const controls = useDragControls();
  const autoScroll = useDragAutoScroll();
  const style = CONTENT_KIND_STYLE[item.draft.type];
  const Icon = style.icon;
  const problem = validateDraft(item.draft);
  return (
    <Reorder.Item value={item.key} layout="position" dragListener={false} dragControls={controls}
                  onDragStart={autoScroll.start} onDrag={autoScroll.move} onDragEnd={autoScroll.stop}
                  className="rounded-xl border border-gray-100 bg-white"
                  whileDrag={{ scale: 1.01, boxShadow: '0 12px 32px rgba(17,24,39,0.15)', zIndex: 10 }}>
      <div className="flex items-center gap-2 p-2.5">
        <button type="button" aria-label="Arrastar para reordenar" title="Arraste para mudar a ordem"
                onPointerDown={(e) => { e.preventDefault(); controls.start(e); }}
                className="touch-none cursor-grab active:cursor-grabbing p-2 -m-1 rounded-lg text-[#6B7280] hover:text-[#374151] hover:bg-gray-50">
          <GripVertical className="w-4 h-4" />
        </button>
        <button type="button" onClick={onToggle} className="flex items-center gap-3 flex-1 min-w-0 text-left">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: style.bg }}>
            <Icon className="w-4 h-4" style={{ color: style.color }} />
          </div>
          <div className="min-w-0">
            <div className="text-xs truncate" style={{ fontWeight: 600, color: '#111827' }}>{position}. {item.draft.title || 'Sem título'}</div>
            <div className="text-xs" style={{ color: style.color }}>
              {style.label}{problem && <span className="text-[#B45309]"> · incompleto</span>}
            </div>
          </div>
        </button>
        <button type="button" onClick={onToggle} className="p-2 rounded-lg text-[#6B7280] hover:bg-gray-50" aria-label={item.open ? 'Recolher' : 'Editar'} aria-expanded={item.open}>
          {item.open ? <ChevronUp className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
        </button>
        <button type="button" onClick={async () => {
                  const ok = await confirmAction({ title: 'Remover este conteúdo?', description: 'Ele ainda não foi salvo; será descartado deste dia.', confirmLabel: 'Remover' });
                  if (ok) onRemove();
                }}
                className="p-2 rounded-lg text-[#6B7280] hover:text-[#B00003] hover:bg-[#FEF2F2] transition-colors" aria-label="Remover">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      {item.open && (
        <div className="px-3 pb-3 pt-3 border-t border-gray-100 bg-[#F8FAFC] rounded-b-xl">
          <ContentBuilder draft={item.draft} onChange={onChange} />
        </div>
      )}
    </Reorder.Item>
  );
}
