import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Gamepad2, Lightbulb, Loader2, Quote, Sparkles, Star, VideoOff } from 'lucide-react';
import { fetchBlobUrl } from '../../../services/http';
import type { AttachmentDTO } from '../../../services/fileService';
import { parseWordwall, youtubeEmbedUrl, type ApiContentQuestion, type LessonBlock } from './contentModel';

/* ------------------------------------------------------------------ */
/* Aula em blocos                                                       */
/* ------------------------------------------------------------------ */

export function LessonBlocksView({ blocks }: { blocks: LessonBlock[] }) {
  return (
    <div className="space-y-4">
      {blocks.map((block) => <BlockView key={block.id} block={block} />)}
    </div>
  );
}

function BlockView({ block }: { block: LessonBlock }) {
  switch (block.type) {
    case 'heading':
      return <h3 className="text-lg sm:text-xl font-bold text-[#111827] leading-snug break-words">{block.text}</h3>;
    case 'text':
      return <p className="text-sm sm:text-[15px] text-[#374151] leading-relaxed whitespace-pre-wrap break-words">{block.text}</p>;
    case 'keypoints':
      return (
        <div className="rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1E88E5] mb-2">
            <Star className="w-3.5 h-3.5" /> Pontos importantes
          </div>
          <ul className="space-y-2">
            {(block.items ?? []).filter(Boolean).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-[#1E3A5F]">
                <CheckCircle2 className="w-4 h-4 text-[#1E88E5] mt-0.5 flex-shrink-0" />
                <span className="break-words min-w-0">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    case 'tip':
      return (
        <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-4 flex items-start gap-3">
          <Lightbulb className="w-5 h-5 text-[#F59E0B] flex-shrink-0 mt-0.5" />
          <p className="text-sm text-[#92400E] leading-relaxed whitespace-pre-wrap break-words min-w-0">{block.text}</p>
        </div>
      );
    case 'example':
      return (
        <div className="rounded-2xl bg-[#F0FDF4] border-l-4 border-[#22C55E] p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#16A34A] mb-1.5">
            <Quote className="w-3.5 h-3.5" /> Exemplo
          </div>
          <p className="text-sm text-[#14532D] italic leading-relaxed whitespace-pre-wrap break-words">{block.text}</p>
        </div>
      );
    case 'vocabulary':
      return (
        <div className="rounded-2xl border border-gray-100 overflow-hidden bg-white">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8B5CF6] px-4 py-2.5 bg-[#F5F3FF]">
            <Sparkles className="w-3.5 h-3.5" /> Vocabulário
          </div>
          <dl className="divide-y divide-gray-100">
            {(block.pairs ?? []).map((pair, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-0.5 sm:gap-4 px-4 py-2.5">
                <dt className="text-sm font-semibold text-[#111827] break-words">{pair.term}</dt>
                <dd className="text-sm text-[#6B7280] break-words">{pair.meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      );
    case 'divider':
      return <hr className="border-t border-dashed border-gray-200" />;
  }
}

/* ------------------------------------------------------------------ */
/* Vídeo do YouTube                                                     */
/* ------------------------------------------------------------------ */

export function YouTubeEmbed({ url, title }: { url?: string | null; title: string }) {
  const embed = youtubeEmbedUrl(url);
  if (!embed) {
    return (
      <div className="aspect-video w-full rounded-2xl bg-gray-100 border border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 text-[#9CA3AF] text-sm">
        <VideoOff className="w-7 h-7" />
        Cole um link do YouTube para ver a prévia
      </div>
    );
  }
  return (
    <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-sm">
      <iframe
        src={embed}
        title={title}
        className="w-full h-full"
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Jogo do Wordwall                                                     */
/* ------------------------------------------------------------------ */

export function WordwallGame({ url, title }: { url?: string | null; title: string }) {
  const link = parseWordwall(url);
  if (!link) {
    return (
      <div className="aspect-[4/3] sm:aspect-video w-full rounded-2xl bg-[#FFF7ED] border border-dashed border-[#FED7AA] flex flex-col items-center justify-center gap-2 text-[#C2410C] text-sm text-center p-4">
        <Gamepad2 className="w-8 h-8" />
        Cole o código de incorporação do Wordwall para ver o jogo aqui
      </div>
    );
  }
  if (!link.embed) {
    return (
      <div className="rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm flex-shrink-0">
          <Gamepad2 className="w-6 h-6 text-[#F97316]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-[#111827]">Jogo do Wordwall</div>
          <div className="text-xs text-[#9A3412]">O jogo abre no site do Wordwall, em outra aba.</div>
        </div>
        <a href={link.url} target="_blank" rel="noopener noreferrer"
           className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C]">
          <Gamepad2 className="w-4 h-4" /> Jogar no Wordwall
        </a>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {/* O Wordwall gera iframes de ~500x380: proporção 4:3, ocupando a largura disponível. */}
      <div className="w-full max-w-3xl mx-auto aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-gray-100 shadow-sm">
        <iframe
          src={link.url}
          title={title}
          className="w-full h-full"
          loading="lazy"
          allow="fullscreen; autoplay"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      <div className="flex justify-center">
        <a href={link.url} target="_blank" rel="noopener noreferrer"
           className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] hover:text-[#F97316]">
          <ExternalLink className="w-3.5 h-3.5" /> Abrir o jogo em tela cheia
        </a>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Leitura em PDF                                                       */
/* ------------------------------------------------------------------ */

/** Mostra o primeiro PDF dentro da página (no celular, botão para abrir em tela cheia). */
export function PdfReader({ attachment }: { attachment: AttachmentDTO }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let created: string | null = null;
    let active = true;
    fetchBlobUrl(`/files/${attachment.id}`)
      .then((blobUrl) => {
        created = blobUrl;
        if (active) setUrl(blobUrl);
        else URL.revokeObjectURL(blobUrl);
      })
      .catch(() => { if (active) setError(true); });
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [attachment.id]);

  if (error) {
    return <div className="rounded-2xl bg-[#FEF2F2] text-[#991B1B] text-sm p-4">Não foi possível carregar o PDF.</div>;
  }
  if (!url) {
    return (
      <div className="h-40 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-[#1E88E5]" />
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <iframe src={url} title={attachment.name}
              className="hidden sm:block w-full h-[70vh] min-h-[420px] rounded-2xl border border-gray-100 bg-white" />
      <a href={url} target="_blank" rel="noopener"
         className="sm:hidden flex items-center justify-center gap-2 w-full py-3 rounded-2xl text-sm font-semibold text-white bg-[#EF4444] hover:bg-[#DC2626]">
        <ExternalLink className="w-4 h-4" /> Abrir PDF
      </a>
      <a href={url} target="_blank" rel="noopener"
         className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#6B7280] hover:text-[#1E88E5]">
        <ExternalLink className="w-3.5 h-3.5" /> Abrir em tela cheia
      </a>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Gabarito (visão do professor)                                        */
/* ------------------------------------------------------------------ */

export function QuestionsAnswerKey({ questions }: { questions: ApiContentQuestion[] }) {
  return (
    <ol className="space-y-3">
      {questions.map((q, i) => (
        <li key={q.id} className="rounded-2xl bg-white border border-gray-100 p-4">
          <div className="flex items-start gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#FFFBEB] text-[#B45309] text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
            <div className="text-sm font-semibold text-[#111827] flex-1 min-w-0 break-words">{q.statement}</div>
            <span className="text-xs font-semibold text-[#B45309] whitespace-nowrap">{q.points} pts</span>
          </div>
          {(q.options?.length ?? 0) > 0 ? (
            <ul className="mt-3 space-y-1.5">
              {q.options!.map((option, j) => {
                const correct = option === q.correctAnswer;
                return (
                  <li key={j} className={`text-sm rounded-xl px-3 py-2 border flex items-center gap-2 ${correct ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534] font-semibold' : 'border-gray-100 text-[#374151]'}`}>
                    {correct ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <span className="w-4 h-4 rounded-full border border-gray-300 flex-shrink-0" />}
                    <span className="break-words min-w-0">{option}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-2 text-sm text-[#166534]">Resposta esperada: <strong>{q.correctAnswer}</strong></div>
          )}
          {q.explanation && <div className="mt-2 text-xs text-[#6B7280]">{q.explanation}</div>}
        </li>
      ))}
    </ol>
  );
}
