package com.br.intellecti.dto.progress;

import java.util.List;
import java.util.UUID;

/** Correção de um quiz/exercício do plano de estudo. */
public record ContentQuizResultDTO(
        int correctCount,
        int total,
        int pointsEarned,
        int maxPoints,
        List<QuestionResult> results,
        AssignmentProgressDTO progress
) {
    public record QuestionResult(
            UUID questionId,
            String answer,
            boolean correct,
            String correctAnswer,
            String explanation,
            int pointsEarned
    ) {
    }
}
