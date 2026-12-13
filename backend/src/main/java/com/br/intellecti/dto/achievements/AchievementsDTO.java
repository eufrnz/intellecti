package com.br.intellecti.dto.achievements;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/** Conquistas de um aluno: famílias com nível atual e próxima meta, meta da semana e histórico. */
public record AchievementsDTO(
        int totalLevels,
        WeeklyGoal weeklyGoal,
        List<Family> families,
        List<Unlocked> unlocked
) {
    /** Meta dinâmica de dias de estudo na semana atual. */
    public record WeeklyGoal(LocalDate weekStart, int goal, int done, boolean achieved, long weeksAchieved) {
    }

    /**
     * Uma família de conquistas. {@code level} 0 = nada desbloqueado ainda; {@code previousTarget} é o alvo
     * do nível atual e {@code nextTarget} o do próximo (sempre existe: os níveis são infinitos).
     */
    public record Family(String code, String title, String description, String unit, String icon, long value,
                         int level, String tier, long previousTarget, long nextTarget, int nextLevel,
                         String nextTier) {
    }

    public record Unlocked(UUID id, String code, String title, String icon, int level, String tier, long target,
                           String unit, LocalDateTime unlockedAt, boolean seen) {
    }

    /** Conquista recente de um aluno, para o painel do professor. */
    public record Recent(UUID studentId, String studentName, String code, String title, String icon, int level,
                         String tier, long target, String unit, LocalDateTime unlockedAt) {
    }
}
