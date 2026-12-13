package com.br.intellecti.dto.lessons.request;

import com.br.intellecti.models.enums.QuestionType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Pergunta de quiz (MULTIPLE_CHOICE com opções) ou de exercício (SHORT_ANSWER). */
public record ContentQuestionRequestDTO(
        @NotBlank(message = "Escreva o enunciado de todas as perguntas.")
        String statement,
        QuestionType questionType,
        @Size(max = 10, message = "Máximo de 10 alternativas por pergunta.")
        List<String> options,
        @NotBlank(message = "Informe a resposta correta de todas as perguntas.")
        String correctAnswer,
        String explanation,
        @Min(value = 0, message = "A pontuação não pode ser negativa.")
        @Max(value = 1000, message = "Pontuação muito alta.")
        Integer points
) {
}
