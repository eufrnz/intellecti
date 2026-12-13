import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, HelpCircle, Loader2, RotateCcw, Send, Trophy, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  answerContentQuestion, setContentCompleted, submitContentQuiz,
  type AssignmentProgressDTO, type ContentDTO, type ContentProgressDTO, type ContentQuizResultDTO,
} from '../../services/StudentAssignmentService';
import { AttachmentList, AttachmentsHeader } from '../shared/Attachments';
import { CONTENT_KIND_STYLE, isPdf, kindOf, parseBlocks } from '../shared/content/contentModel';
import { LessonBlocksView, PdfReader, WordwallGame, YouTubeEmbed } from '../shared/content/ContentViews';
import { confirmAction } from '../shared/confirm';

interface ContentCardProps {
  assignmentId: string;
  content: ContentDTO;
  progress?: ContentProgressDTO;
  onProgress: (progress: AssignmentProgressDTO) => void;
}

interface Feedback {
  correct: boolean;
  correctAnswer: string;
  explanation: string | null;
  pointsEarned: number;
}

export function ContentCard({ assignmentId, content, progress, onProgress }: ContentCardProps) {
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState(progress?.answer ?? '');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const completed = Boolean(progress?.completed);
  const question = content.question;
  const kind = kindOf(content.type);
  const style = CONTENT_KIND_STYLE[kind];
  const Icon = style.icon;
  const blocks = useMemo(() => parseBlocks(content.blocks), [content.blocks]);
  const attachments = content.attachments ?? [];
  const pdf = kind === 'READING' ? attachments.find(isPdf) : undefined;
  const hasQuiz = (kind === 'QUIZ' || kind === 'EXERCISE') && (content.questions?.length ?? 0) > 0;

  const toggleCompleted = async () => {
    setBusy(true);
    try {
      onProgress(await setContentCompleted(assignmentId, content.id, !completed));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao atualizar progresso.');
    } finally {
      setBusy(false);
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim()) return;
    setBusy(true);
    try {
      const result = await answerContentQuestion(assignmentId, content.id, answer);
      setFeedback(result);
      onProgress(result.progress);
      if (result.correct) toast.success(`Resposta correta! +${result.pointsEarned} pts`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao enviar resposta.');
    } finally {
      setBusy(false);
    }
  };

  const previousCorrect = feedback ? feedback.correct : progress?.correct;

  return (
    <div className={`rounded-3xl p-4 sm:p-5 border transition-colors ${completed ? 'bg-[#F0FDF4] border-[#BBF7D0]' : 'bg-[#F8FAFC] border-gray-100'}`}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-[#111827] break-words">{content.title}</h3>
          <p className="text-xs text-[#6B7280]">Etapa {content.orderIndex}</p>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold flex-shrink-0"
              style={{ background: style.bg, color: style.color }}>
          <Icon className="w-3.5 h-3.5" /> {style.label}
        </span>
      </div>

      {kind === 'LESSON' && blocks.length > 0 ? (
        <LessonBlocksView blocks={blocks} />
      ) : content.content?.trim() ? (
        <div className="text-sm text-[#374151] leading-relaxed whitespace-pre-wrap break-words">{content.content}</div>
      ) : null}

      {kind === 'VIDEO' && <div className="mt-4"><YouTubeEmbed url={content.videoUrl} title={content.title} /></div>}

      {kind === 'WORDWALL' && <div className="mt-4"><WordwallGame url={content.externalUrl} title={content.title} /></div>}

      {pdf && <div className="mt-4"><PdfReader attachment={pdf} /></div>}

      {hasQuiz && (
        <QuizPlayer
          assignmentId={assignmentId}
          content={content}
          progress={progress}
          onProgress={onProgress}
          exercise={kind === 'EXERCISE'}
        />
      )}

      {attachments.length > 0 && (
        <div className="mt-4 space-y-1.5">
          <AttachmentsHeader count={attachments.length} />
          <AttachmentList attachments={attachments} />
        </div>
      )}

      {question && !hasQuiz && (
        <div className="mt-4 rounded-2xl bg-white border border-[#FDE68A] p-4 space-y-3">
          <div className="flex items-start gap-2">
            <HelpCircle className="w-4 h-4 text-[#F59E0B] mt-0.5 flex-shrink-0" />
            <div className="text-sm font-semibold text-[#111827] min-w-0 break-words">{question.statement}</div>
            <span className="ml-auto text-xs font-semibold text-[#B45309] whitespace-nowrap">{question.points} pts</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') void submitAnswer(); }}
              placeholder="Sua resposta"
              className="flex-1 min-w-0 px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-[#F59E0B]"
            />
            <button
              disabled={busy || !answer.trim()}
              onClick={submitAnswer}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#F59E0B] text-white disabled:opacity-50 flex items-center justify-center"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Responder'}
            </button>
          </div>
          {previousCorrect !== null && previousCorrect !== undefined && (
            <div className={`text-sm rounded-xl px-3 py-2 flex items-start gap-2 ${previousCorrect ? 'bg-[#F0FDF4] text-[#166534]' : 'bg-[#FEF2F2] text-[#991B1B]'}`}>
              {previousCorrect ? <CheckCircle2 className="w-4 h-4 mt-0.5" /> : <XCircle className="w-4 h-4 mt-0.5" />}
              <div>
                <div className="font-semibold">{previousCorrect ? 'Correto!' : 'Ainda não.'}</div>
                {feedback && !feedback.correct && <div>Resposta esperada: <strong>{feedback.correctAnswer}</strong></div>}
                {feedback?.explanation && <div className="mt-1">{feedback.explanation}</div>}
              </div>
            </div>
          )}
        </div>
      )}

      {!hasQuiz && (
        <div className="mt-4 flex justify-end">
          <button
            disabled={busy}
            onClick={toggleCompleted}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${completed ? 'bg-[#22C55E] text-white' : 'bg-white border border-gray-200 text-[#374151] hover:border-[#22C55E]'}`}
          >
            {completed ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
            {completed ? 'Concluído' : 'Marcar como concluído'}
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Quiz / exercício                                                     */
/* ------------------------------------------------------------------ */

interface StoredAttempt {
  answers: Record<string, string>;
  correct: string[];
}

function parseAttempt(raw?: string | null): StoredAttempt | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredAttempt>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.answers !== 'object') return null;
    return { answers: parsed.answers ?? {}, correct: Array.isArray(parsed.correct) ? parsed.correct : [] };
  } catch {
    return null;
  }
}

function QuizPlayer({ assignmentId, content, progress, onProgress, exercise }: {
  assignmentId: string;
  content: ContentDTO;
  progress?: ContentProgressDTO;
  onProgress: (progress: AssignmentProgressDTO) => void;
  exercise: boolean;
}) {
  const questions = content.questions ?? [];
  const previous = useMemo(() => parseAttempt(progress?.answer), [progress?.answer]);
  const [answers, setAnswers] = useState<Record<string, string>>(previous?.answers ?? {});
  const [result, setResult] = useState<ContentQuizResultDTO | null>(null);
  const [retaking, setRetaking] = useState(false);
  const [busy, setBusy] = useState(false);

  const showPrevious = !result && !retaking && previous !== null && Boolean(progress?.completed);
  const locked = Boolean(result) || showPrevious;
  const answered = questions.filter((q) => answers[q.id]?.trim()).length;
  const maxPoints = questions.reduce((sum, q) => sum + (q.points ?? 0), 0);
  const resultById = new Map(result?.results.map((r) => [r.questionId, r]));

  const submit = async () => {
    if (answered < questions.length) {
      const ok = await confirmAction({
        tone: 'warning',
        title: 'Há questões em branco',
        description: `Você respondeu ${answered} de ${questions.length}. Questões em branco contam como erradas.`,
        confirmLabel: 'Enviar mesmo assim',
        cancelLabel: 'Continuar respondendo',
      });
      if (!ok) return;
    }
    setBusy(true);
    try {
      const res = await submitContentQuiz(assignmentId, content.id, answers);
      setResult(res);
      setRetaking(false);
      onProgress(res.progress);
      toast.success(`${res.correctCount} de ${res.total} corretas · +${res.pointsEarned} pts`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erro ao enviar respostas.');
    } finally {
      setBusy(false);
    }
  };

  const retake = () => {
    setResult(null);
    setRetaking(true);
    setAnswers({});
  };

  const summary = result
    ? { correct: result.correctCount, total: result.total, points: result.pointsEarned }
    : showPrevious
      ? { correct: previous!.correct.length, total: questions.length, points: progress?.pointsEarned ?? 0 }
      : null;

  return (
    <div className="mt-4 space-y-3">
      {summary && (
        <div className="rounded-2xl bg-white border border-gray-100 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-3 flex-1">
            <div className="w-11 h-11 rounded-xl bg-[#FFFBEB] flex items-center justify-center flex-shrink-0">
              <Trophy className="w-5 h-5 text-[#F59E0B]" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#111827]">{summary.correct} de {summary.total} corretas</div>
              <div className="text-xs text-[#6B7280]">{summary.points} de {maxPoints} pontos{showPrevious ? ' · última tentativa' : ''}</div>
            </div>
          </div>
          <button onClick={retake}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 bg-white text-[#374151] hover:border-[#1E88E5] hover:text-[#1E88E5]">
            <RotateCcw className="w-4 h-4" /> Refazer
          </button>
        </div>
      )}

      <ol className="space-y-3">
        {questions.map((q, index) => {
          const r = resultById.get(q.id);
          const wasCorrect = r ? r.correct : showPrevious ? previous!.correct.includes(q.id) : null;
          const value = answers[q.id] ?? '';
          return (
            <li key={q.id} className={`rounded-2xl bg-white border p-4 space-y-3 ${wasCorrect === true ? 'border-[#BBF7D0]' : wasCorrect === false ? 'border-[#FECACA]' : 'border-gray-100'}`}>
              <div className="flex items-start gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#EFF6FF] text-[#1E88E5] text-xs font-bold flex items-center justify-center flex-shrink-0">{index + 1}</span>
                <div className="text-sm font-semibold text-[#111827] flex-1 min-w-0 break-words whitespace-pre-wrap">{q.statement}</div>
                <span className="text-xs font-semibold text-[#B45309] whitespace-nowrap">{q.points} pts</span>
              </div>

              {exercise || q.options.length === 0 ? (
                <textarea
                  value={value}
                  disabled={locked}
                  rows={2}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  placeholder="Sua resposta"
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl resize-y focus:outline-none focus:border-[#22C55E] disabled:bg-gray-50"
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup">
                  {q.options.map((option, j) => {
                    const selected = value === option;
                    const isCorrectOption = r && option === r.correctAnswer;
                    const tone = r
                      ? isCorrectOption ? 'border-[#22C55E] bg-[#F0FDF4] text-[#166534]'
                        : selected ? 'border-[#EF4444] bg-[#FEF2F2] text-[#991B1B]' : 'border-gray-100 text-[#6B7280]'
                      : selected ? 'border-[#1E88E5] bg-[#EFF6FF] text-[#1E3A8A]' : 'border-gray-200 text-[#374151] hover:border-[#1E88E5]/50';
                    return (
                      <button
                        key={j}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={locked}
                        onClick={() => setAnswers({ ...answers, [q.id]: option })}
                        className={`flex items-center gap-2.5 text-left text-sm rounded-xl border-2 px-3 py-2.5 transition-colors disabled:cursor-default ${tone}`}
                      >
                        <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[11px] font-bold flex-shrink-0 ${selected ? 'border-current' : 'border-gray-300 text-[#9CA3AF]'}`}>
                          {String.fromCharCode(65 + j)}
                        </span>
                        <span className="break-words min-w-0">{option}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {wasCorrect !== null && (
                <div className={`text-sm rounded-xl px-3 py-2 flex items-start gap-2 ${wasCorrect ? 'bg-[#F0FDF4] text-[#166534]' : 'bg-[#FEF2F2] text-[#991B1B]'}`}>
                  {wasCorrect ? <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                  <div className="min-w-0">
                    <div className="font-semibold">{wasCorrect ? `Correto! +${r?.pointsEarned ?? q.points} pts` : 'Incorreto'}</div>
                    {r && !r.correct && <div className="break-words">Resposta correta: <strong>{r.correctAnswer}</strong></div>}
                    {r?.explanation && <div className="mt-1 break-words">{r.explanation}</div>}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {!locked && (
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2">
          <span className="text-xs text-[#6B7280] text-center sm:text-left">{answered} de {questions.length} respondidas</span>
          <button
            disabled={busy || answered === 0}
            onClick={submit}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, #1E88E5, #42A5F5)' }}
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Enviar respostas
          </button>
        </div>
      )}
    </div>
  );
}
