package com.br.intellecti.dto.teacher;

import com.br.intellecti.dto.achievements.AchievementsDTO;
import com.br.intellecti.dto.activities.PointsDTO;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/** Indicadores reais do painel e da tela de Analytics do professor. */
public record TeacherOverviewDTO(
        long totalStudents,
        long studyPlans,
        long publishedStudyPlans,
        long assignments,
        long activeAssignments,
        long activities,
        long publishedActivities,
        long submissions,
        long pendingGrading,
        double avgAssignmentCompletion,
        double avgActivityScore,
        long studentsActiveThisWeek,
        List<WeekPoint> weeklySubmissions,
        List<AssignmentProgress> assignmentProgress,
        List<ActivityDifficulty> hardestActivities,
        List<RecentSubmission> recentSubmissions,
        List<PointsDTO> topStudents,
        List<AttentionStudent> attentionStudents,
        List<AchievementsDTO.Recent> recentAchievements,
        List<ScoreBucket> scoreDistribution,
        List<CategoryStats> categories
) {
    /** Semana (segunda a domingo): entregas, corrigidas e alunos que acessaram a plataforma. */
    public record WeekPoint(LocalDate weekStart, long submissions, long graded, long activeStudents) {
    }

    /** Aluno que precisa de atenção: sem acesso recente, prazo vencido ou atrasado num plano. */
    public record AttentionStudent(UUID studentId, String studentName, LocalDate lastLoginDate, List<String> reasons) {
    }

    /** Faixa de nota (em %) e quantas entregas corrigidas caíram nela. */
    public record ScoreBucket(String label, long count) {
    }

    /** Entregas e nota média por aba da biblioteca (Gramática, Vocabulário, Skills). */
    public record CategoryStats(String category, long submissions, double avgPercentage) {
    }

    public record AssignmentProgress(UUID id, String title, LocalDate dueDate, int students, double avgPercentage,
                                     long completed) {
    }

    public record ActivityDifficulty(UUID id, String title, String topic, double avgPercentage, long attempts) {
    }

    public record RecentSubmission(UUID id, UUID activityId, UUID topicId, String studentName, String activityTitle,
                                   String status, Integer score, Integer maxScore, LocalDateTime submittedAt) {
    }
}
