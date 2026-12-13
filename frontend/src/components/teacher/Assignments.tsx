import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, Calendar, Users, Clock, CheckCircle, Check, X, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import type { NavigationProps } from '../../App';
import { 
  createAssignment, 
  fetchAllStudents, 
  fetchAssignments, 
  type StudentResponse,
  fetchAssignmentProgress,
  type StudentAssignmentProgress,
} from '../../services/assignmentService';
import { fetchStudyPlans, type StudyPlanResponse } from '../../services/lessonService';
import { ListSkeleton } from '../shared/Skeletons';
import { pillTabClass, plural, primaryButtonClass } from '../shared/activityStyles';

// Tipagem da resposta de tarefa vinda do seu backend
export interface AssignmentResponse {
  id: string;
  studyPlanTitle: string;
  availableAt: string; // formato "DD/MM/YYYY" ou "YYYY-MM-DD"
  dueDate: string;     // formato "DD/MM/YYYY" ou "YYYY-MM-DD"
  studentsId: string[];  // Lista com IDs ou objetos dos alunos
  // Caso sua API já traga esses campos adicionais do banco, adicione-os aqui:
  name?: string;
  status?: string;
  completionRate?: number;
  avgGrade?: number;
}

// Status derivado das datas: a atribuição abre em availableAt e fecha sozinha após dueDate.
const statusConfig: Record<string, {bg: string; text: string; dot: string; label: string}> = {
  active: { bg: '#F0FDF4', text: '#15803D', dot: '#22C55E', label: 'Em andamento' },
  upcoming: { bg: '#FFFBEB', text: '#B45309', dot: '#F59E0B', label: 'Agendada' },
  completed: { bg: '#F3F4F6', text: '#4B5563', dot: '#9CA3AF', label: 'Encerrada' },
};

const STATUS_FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'active', label: 'Em andamento' },
  { id: 'upcoming', label: 'Agendadas' },
  { id: 'completed', label: 'Encerradas' },
] as const;

// "2026-12-07" → "07 de dez." (o mesmo formato do painel)
const formatShortDate = (iso: string) => {
  if (!iso) return '';
  const date = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(date);
};

// Converte "YYYY-MM-DD" para "DD/MM/YYYY"
const formatDateToBR = (dateStr: string): string => {
  if (!dateStr) return '';
  if (dateStr.includes('/')) return dateStr; // Já está formatada
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
};

export function Assignments(_props: NavigationProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  
  // Estado que guardará as tarefas vindas do seu banco
  const [assignmentsList, setAssignmentsList] = useState<AssignmentResponse[]>([]);
  const [progressByAssignment, setProgressByAssignment] = useState<Record<string, StudentAssignmentProgress[]>>({});
  const [expandedAssignment, setExpandedAssignment] = useState<string | null>(null);
  // Começa carregando: a primeira busca roda ao montar; recargas (após criar) não piscam o skeleton.
  const [isLoadingAssignments, setIsLoadingAssignments] = useState(true);

  const [createForm, setCreateForm] = useState({
    planId: '',
    availableDate: '',
    dueDate: '',
  });
  const [availablePlans, setAvailablePlans] = useState<StudyPlanResponse[]>([]);
  const [studentsList, setStudentsList] = useState<StudentResponse[]>([]);
  const [isSavingAssignment, setIsSavingAssignment] = useState(false);

  // Carrega todos os dados necessários da API ao montar a tela
  const loadData = async () => {
    try {
      const [plans, students, dbAssignments] = await Promise.all([
        fetchStudyPlans(), 
        fetchAllStudents(),
        fetchAssignments()
      ]);
      // Só planos publicados podem ser atribuídos aos alunos.
      setAvailablePlans(plans.filter((plan) => (plan.studyPlanStatus || '').toUpperCase() === 'PUBLISHED'));
      setStudentsList(students);
      const progressEntries = await Promise.all(
        dbAssignments.map(async (a) => [a.id, await fetchAssignmentProgress(a.id).catch(() => [])] as const)
      );
      const progressMap = Object.fromEntries(progressEntries);
      setProgressByAssignment(progressMap);
      setAssignmentsList(dbAssignments.map((a) => {
        const rows = progressMap[a.id] ?? [];
        const avg = (values: number[]) => (values.length ? Math.round(values.reduce((x, y) => x + y, 0) / values.length) : 0);
        const today = new Date().toISOString().slice(0, 10);
        return {
          ...a,
          status: a.availableAt > today ? 'upcoming' : a.dueDate && a.dueDate < today ? 'completed' : 'active',
          completionRate: avg(rows.map((r) => r.percentage ?? 0)),
          avgGrade: avg(rows.map((r) => r.grade ?? 0)),
        };
      }));
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar os dados do servidor.');
    } finally {
      setIsLoadingAssignments(false);
    }
  };

  useEffect(() => {
    // Carregamento inicial: o setState só acontece depois do await (assíncrono), não durante o efeito.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadData();
  }, []);

  // Esc fecha o modal de criação.
  useEffect(() => {
    if (!showCreate) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !isSavingAssignment) setShowCreate(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showCreate, isSavingAssignment]);

  const todayIso = new Date().toISOString().slice(0, 10);

  // Filtra as tarefas vindas do banco baseado na busca e no status selecionado
  const filtered = assignmentsList.filter(a => {
    const nameToSearch = (a.name || a.studyPlanTitle || '').toLowerCase();
    const planToSearch = (a.studyPlanTitle || '').toLowerCase();
    const matchesSearch = nameToSearch.includes(searchQuery.toLowerCase()) || planToSearch.includes(searchQuery.toLowerCase());
    
    // Tratativa caso o banco ainda não retorne um status estruturado
    const currentStatus = a.status || 'active'; 
    const matchesStatus = selectedStatus === 'all' || currentStatus === selectedStatus;
    
    return matchesSearch && matchesStatus;
  });

  const toggleStudent = (studentId: string) => {
    setSelectedStudents(prev =>
      prev.includes(studentId) ? prev.filter(s => s !== studentId) : [...prev, studentId]
    );
  };

  const handleCreate = async () => {
    if (!createForm.planId) { toast.error('Escolha um plano de estudo.'); return; }
    if (selectedStudents.length === 0) { toast.error('Selecione pelo menos um aluno.'); return; }
    if (!createForm.dueDate) { toast.error('Defina o prazo de entrega.'); return; }
    if (createForm.dueDate < (createForm.availableDate || todayIso)) {
      toast.error('O prazo precisa ser depois da data de início.');
      return;
    }

    const selectedPlan = availablePlans.find(plan => plan.id === createForm.planId);
    if (!selectedPlan?.id) {
      toast.error('Plano de estudo inválido.');
      return;
    }

    setIsSavingAssignment(true);

    const rawAvailableDate = createForm.availableDate || new Date().toISOString().split('T')[0];

    try {
      await createAssignment({
        studyPlanId: selectedPlan.id,
        availableAt: formatDateToBR(rawAvailableDate),
        dueDate: formatDateToBR(createForm.dueDate),
        students: selectedStudents,
      });
      
      toast.success('Atribuição publicada com sucesso!');
      setShowCreate(false);
      setSelectedStudents([]);
      setCreateForm({ planId: '', availableDate: '', dueDate: '' });
      
      // Recarrega a lista para mostrar a nova tarefa na hora
      await loadData();
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível publicar a atribuição. Tente novamente.');
    } finally {
      setIsSavingAssignment(false);
    }
  };

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl lg:text-2xl" style={{fontWeight: 700, color: '#111827'}}>Atribuições</h1>
          <p className="text-[#6B7280] text-sm mt-0.5">
            {plural(assignmentsList.length, 'atribuição', 'atribuições')} · {assignmentsList.filter(a => (a.status || 'active') === 'active').length} em andamento
          </p>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className={primaryButtonClass}>
          <Plus className="w-4 h-4" aria-hidden="true"/>
          Nova atribuição
        </button>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" aria-hidden="true"/>
          <input
            type="search"
            aria-label="Buscar atribuições por plano"
            placeholder="Buscar por plano de estudo…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E88E5]/20 focus:border-[#1E88E5]"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filtrar por status">
          {STATUS_FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selectedStatus === id}
              onClick={() => setSelectedStatus(id)}
              className={pillTabClass(selectedStatus === id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading state */}
      {isLoadingAssignments ? (
        <ListSkeleton rows={3} />
      ) : (
        /* Assignment cards */
        <div className="space-y-3">
          {filtered.map(assignment => {
            const statusKey = assignment.status || 'active';
            const s = statusConfig[statusKey] || statusConfig.active;
            const totalStudents = assignment.studentsId ? assignment.studentsId.length : 0;
            const compRate = assignment.completionRate ?? 0;
            const avgG = assignment.avgGrade ?? 0;

            return (
              <motion.div
                key={assignment.id}
                layout
                className="bg-white rounded-2xl p-4 lg:p-5 shadow-[0_2px_16px_rgba(0,0,0,0.06)] border border-gray-50 hover:shadow-[0_4px_24px_rgba(0,0,0,0.08)] transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h3 className="text-base" style={{fontWeight: 700, color: '#111827'}}>
                        {assignment.name || assignment.studyPlanTitle}
                      </h3>
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs" style={{background: s.bg, color: s.text, fontWeight: 600}}>
                        <div className="w-1.5 h-1.5 rounded-full" style={{background: s.dot}} aria-hidden="true"/>
                        {s.label}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7280]">
                      <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" aria-hidden="true"/> {plural(totalStudents, 'aluno', 'alunos')}</span>
                      <span className="flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true"/>
                        {assignment.availableAt ? `${formatShortDate(assignment.availableAt)} → ` : ''}{formatShortDate(assignment.dueDate)}
                      </span>
                      {avgG > 0 && (
                        <span className="flex items-center gap-1 text-[#15803D]"><CheckCircle className="w-3.5 h-3.5" aria-hidden="true"/> Média {avgG} pts</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Progress ring */}
                    <div className="flex flex-col items-center" role="img" aria-label={`${compRate}% concluído`}>
                      <div className="relative w-12 h-12">
                        <svg viewBox="0 0 48 48" className="w-12 h-12 -rotate-90" aria-hidden="true">
                          <circle cx="24" cy="24" r="20" fill="none" stroke="#E5E7EB" strokeWidth="4"/>
                          <circle
                            cx="24"
                            cy="24"
                            r="20"
                            fill="none"
                            stroke={compRate === 100 ? '#22C55E' : '#1E88E5'}
                            strokeWidth="4"
                            strokeDasharray={`${2 * Math.PI * 20}`}
                            strokeDashoffset={`${2 * Math.PI * 20 * (1 - compRate / 100)}`}
                            strokeLinecap="round"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center text-xs tabular-nums" style={{fontWeight: 700, color: '#111827'}}>
                          {compRate}%
                        </div>
                      </div>
                      <div className="text-[10px] text-[#6B7280] mt-0.5">concluído</div>
                    </div>
                    <button
                      type="button"
                      aria-expanded={expandedAssignment === assignment.id}
                      onClick={() => setExpandedAssignment(expandedAssignment === assignment.id ? null : assignment.id)}
                      className="px-3 py-2.5 rounded-xl text-xs border border-gray-200 hover:bg-[#EFF6FF] hover:border-[#1E88E5] hover:text-[#1565C0] transition-colors"
                      style={{fontWeight: 500, color: '#4B5563'}}
                    >
                      {expandedAssignment === assignment.id ? 'Ocultar progresso' : 'Ver progresso'}
                    </button>
                  </div>
                </div>

                {expandedAssignment === assignment.id && (
                  <div className="mt-4 border-t border-gray-100 pt-3 space-y-2">
                    {(progressByAssignment[assignment.id] ?? []).map((row) => (
                      <div key={row.assignmentStudentId} className="flex items-center gap-3 text-sm">
                        <div className="w-28 sm:w-40 truncate text-[#111827]" style={{fontWeight: 500}}>
                          {[row.firstName, row.lastName].filter(Boolean).join(' ') || row.username}
                        </div>
                        <div className="flex-1 bg-gray-100 rounded-full h-2">
                          <div className="h-2 rounded-full" style={{ width: `${row.percentage}%`, background: row.completed ? '#22C55E' : '#1E88E5' }} />
                        </div>
                        <div className="w-11 text-right text-xs text-[#6B7280] tabular-nums">{row.percentage}%</div>
                        <div className="w-14 text-right text-xs tabular-nums" style={{color: '#B45309', fontWeight: 600}}>{row.grade ?? 0} pts</div>
                      </div>
                    ))}
                    {(progressByAssignment[assignment.id] ?? []).length === 0 && (
                      <div className="text-xs text-[#6B7280]">Nenhum aluno nesta atribuição.</div>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {!isLoadingAssignments && filtered.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{background: '#F3F4F6'}}>
            <Clock className="w-8 h-8 text-[#9CA3AF]" aria-hidden="true"/>
          </div>
          {assignmentsList.length === 0 ? (
            <>
              <h3 className="text-base mb-2" style={{fontWeight: 600, color: '#111827'}}>Nenhuma atribuição ainda</h3>
              <p className="text-sm text-[#6B7280] mb-4">Atribua um plano publicado aos seus alunos, com data de início e prazo.</p>
              <button type="button" onClick={() => setShowCreate(true)} className={primaryButtonClass}>
                <Plus className="w-4 h-4" aria-hidden="true"/> Nova atribuição
              </button>
            </>
          ) : (
            <>
              <h3 className="text-base mb-2" style={{fontWeight: 600, color: '#111827'}}>Nada encontrado</h3>
              <p className="text-sm text-[#6B7280]">Tente outra busca ou outro filtro.</p>
            </>
          )}
        </div>
      )}

      {/* Create Assignment Modal */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
            onClick={() => setShowCreate(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="create-assignment-title"
              initial={{ scale: 0.96, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.98, opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 id="create-assignment-title" className="text-xl" style={{fontWeight: 700, color: '#111827'}}>Nova atribuição</h2>
                <button type="button" onClick={() => setShowCreate(false)} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-gray-100 text-[#6B7280]" aria-label="Fechar">
                  <X className="w-5 h-5" aria-hidden="true"/>
                </button>
              </div>

              <div className="space-y-4">
                {/* Study Plan select */}
                <div>
                  <label htmlFor="assignment-plan" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Plano de estudo <span aria-hidden="true" className="text-[#B00003]">*</span></label>
                  <div className="relative">
                    <select
                      id="assignment-plan"
                      value={createForm.planId}
                      onChange={e => setCreateForm({...createForm, planId: e.target.value})}
                      className="w-full px-4 py-3 pr-10 rounded-xl border border-gray-200 bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1E88E5]/20 focus:border-[#1E88E5] appearance-none text-sm"
                      style={{color: createForm.planId ? '#111827' : '#6B7280'}}
                    >
                      <option value="">Escolha um plano publicado…</option>
                      {availablePlans.map(plan => (
                        <option key={plan.id} value={plan.id}>
                          {plan.title ?? `Plano #${plan.id}`}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280] pointer-events-none" aria-hidden="true"/>
                  </div>
                  {availablePlans.length === 0 && (
                    <p className="text-xs text-[#B45309] mt-1.5">Nenhum plano publicado. Publique um plano em “Planos de estudo” para poder atribuí-lo.</p>
                  )}
                </div>

                {/* Students */}
                <div>
                  <div id="assignment-students-label" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>
                    Alunos <span aria-hidden="true" className="text-[#B00003]">*</span> <span className="text-[#6B7280] font-normal">({plural(selectedStudents.length, 'selecionado', 'selecionados')})</span>
                  </div>
                  <div className="border border-gray-200 rounded-xl overflow-hidden" role="group" aria-labelledby="assignment-students-label">
                    {selectedStudents.length > 0 && (
                    <div className="p-3 bg-[#F8FAFC] flex flex-wrap gap-1.5">
                      {selectedStudents.map(studentId => {
                        const student = studentsList.find(s => s.id === studentId);
                        return (
                          <span key={studentId} className="flex items-center gap-1 pl-2 pr-0.5 py-0.5 rounded-lg text-xs" style={{background: '#EFF6FF', color: '#1565C0', fontWeight: 600}}>
                            {student ? `${student.firstName ?? student.username ?? 'Aluno'} ${student.lastName ?? ''}`.trim() : 'Aluno'}
                            <button type="button" onClick={() => toggleStudent(studentId)} className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-[#DBEAFE]" aria-label="Remover aluno da seleção"><X className="w-3 h-3" aria-hidden="true"/></button>
                          </span>
                        );
                      })}
                    </div>
                    )}
                    <div className="max-h-44 overflow-y-auto divide-y divide-gray-50">
                      {studentsList.length === 0 && (
                        <div className="px-4 py-3 text-sm text-[#6B7280]">Nenhum aluno cadastrado ainda.</div>
                      )}
                      {studentsList.map(student => {
                        const studentName = `${student.firstName ?? student.username ?? 'Aluno'} ${student.lastName ?? ''}`.trim();
                        return (
                          <button
                            key={student.id}
                            type="button"
                            aria-pressed={selectedStudents.includes(student.id)}
                            onClick={() => toggleStudent(student.id)}
                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-[#F8FAFC] transition-colors text-left"
                          >
                            <div
                              aria-hidden="true"
                              className="w-4 h-4 rounded flex items-center justify-center border transition-colors"
                              style={{
                                borderColor: selectedStudents.includes(student.id) ? '#1E88E5' : '#D1D5DB',
                                background: selectedStudents.includes(student.id) ? '#1E88E5' : 'white',
                              }}
                            >
                              {selectedStudents.includes(student.id) && <Check className="w-3 h-3 text-white" strokeWidth={3}/>}
                            </div>
                            <span className="text-sm" style={{color: '#111827'}}>{studentName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="assignment-start" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Início <span className="text-[#6B7280] font-normal">(padrão: hoje)</span></label>
                    <input
                      id="assignment-start"
                      type="date"
                      value={createForm.availableDate}
                      onChange={e => setCreateForm({...createForm, availableDate: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1E88E5]/20 focus:border-[#1E88E5] text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="assignment-due" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Prazo <span aria-hidden="true" className="text-[#B00003]">*</span></label>
                    <input
                      id="assignment-due"
                      type="date"
                      min={createForm.availableDate || todayIso}
                      value={createForm.dueDate}
                      onChange={e => setCreateForm({...createForm, dueDate: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#1E88E5]/20 focus:border-[#1E88E5] text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-3 rounded-xl border border-gray-200 text-sm hover:bg-gray-50" style={{fontWeight: 500, color: '#4B5563'}}>
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleCreate}
                  disabled={isSavingAssignment}
                  aria-busy={isSavingAssignment}
                  className={`${primaryButtonClass} flex-1 py-3`}
                >
                  {isSavingAssignment ? 'Publicando…' : 'Publicar atribuição'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}