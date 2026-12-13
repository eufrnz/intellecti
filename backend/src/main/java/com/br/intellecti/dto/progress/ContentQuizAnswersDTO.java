package com.br.intellecti.dto.progress;

import jakarta.validation.constraints.NotNull;

import java.util.Map;
import java.util.UUID;

/** Respostas do aluno a um quiz/exercício: id da pergunta -> resposta. */
public record ContentQuizAnswersDTO(
        @NotNull(message = "Envie as respostas.")
        Map<UUID, String> answers
) {
}
