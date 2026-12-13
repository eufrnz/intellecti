package com.br.intellecti.dto.lessons.request;

import com.br.intellecti.models.enums.ContentType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Conteúdo de um dia. {@code type} é opcional (padrão: LESSON) para manter compatibilidade.
 * <ul>
 *     <li>LESSON: {@code blocks} (JSON) com o layout da aula; {@code content} é o resumo em texto.</li>
 *     <li>VIDEO: {@code videoUrl} com link do YouTube.</li>
 *     <li>QUIZ / EXERCISE: {@code questions}.</li>
 *     <li>READING: PDF enviado depois em /content/{id}/files.</li>
 *     <li>WORDWALL: {@code externalUrl} com o código &lt;iframe&gt; ou link do Wordwall.</li>
 * </ul>
 */
public record ContentRequestDTO(
        @NotBlank(message = "Informe o título do conteúdo.")
        @Size(max = 255, message = "Título muito longo.")
        String title,
        @Size(max = 100_000, message = "Texto muito longo.")
        String content,
        @NotNull(message = "Informe a ordem do conteúdo.")
        @Min(value = 0, message = "A ordem não pode ser negativa.")
        Integer orderIndex,
        ContentType type,
        @Size(max = 1000, message = "Link muito longo.")
        String videoUrl,
        @Size(max = 200_000, message = "Aula muito longa.")
        String blocks,
        @Valid
        @Size(max = 100, message = "Máximo de 100 perguntas por conteúdo.")
        List<ContentQuestionRequestDTO> questions,
        @Size(max = 5000, message = "Código do jogo muito longo.")
        String externalUrl
) {
    /** Construtor usado pelo código antigo (conteúdo de texto simples). */
    public ContentRequestDTO(String title, String content, Integer orderIndex) {
        this(title, content, orderIndex, ContentType.LESSON, null, null, null, null);
    }
}
