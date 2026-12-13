package com.br.intellecti.dto.lessons.response;

import com.br.intellecti.models.enums.QuestionType;

import java.util.List;
import java.util.UUID;

/** Para o aluno, correctAnswer e explanation chegam nulos (revelados só após responder). */
public record ContentQuestionResponseDTO(
        UUID id,
        String statement,
        QuestionType questionType,
        List<String> options,
        String correctAnswer,
        String explanation,
        Integer points
) {
}
