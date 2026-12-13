package com.br.intellecti.service.achievements;

import com.br.intellecti.dto.achievements.AchievementsDTO;
import com.br.intellecti.exception.NotFoundException;
import com.br.intellecti.models.achievements.StudentAchievement;
import com.br.intellecti.models.activities.ActivitySubmission;
import com.br.intellecti.models.enums.SubmissionStatus;
import com.br.intellecti.models.users.Student;
import com.br.intellecti.repository.ActivitySubmissionRepository;
import com.br.intellecti.repository.AssignmentStudentRepository;
import com.br.intellecti.repository.StudentAchievementRepository;
import com.br.intellecti.repository.StudentProgressRepository;
import com.br.intellecti.repository.StudentRepository;
import com.br.intellecti.service.activities.PointsService;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Conquistas dos alunos. Os valores de cada família são calculados a partir dos dados reais
 * (dias de acesso, entregas, notas, pontos, planos e conteúdos); cada nível alcançado é gravado
 * uma única vez, com a data em que foi percebido, para o aluno ser avisado e o professor acompanhar.
 */
@Service
public class AchievementService {

    private final StudentRepository studentRepository;
    private final StudentAchievementRepository achievementRepository;
    private final ActivitySubmissionRepository submissionRepository;
    private final AssignmentStudentRepository assignmentStudentRepository;
    private final StudentProgressRepository progressRepository;
    private final PointsService pointsService;
    private final Clock clock;

    public AchievementService(StudentRepository studentRepository, StudentAchievementRepository achievementRepository,
                              ActivitySubmissionRepository submissionRepository,
                              AssignmentStudentRepository assignmentStudentRepository,
                              StudentProgressRepository progressRepository, PointsService pointsService, Clock clock) {
        this.studentRepository = studentRepository;
        this.achievementRepository = achievementRepository;
        this.submissionRepository = submissionRepository;
        this.assignmentStudentRepository = assignmentStudentRepository;
        this.progressRepository = progressRepository;
        this.pointsService = pointsService;
        this.clock = clock;
    }

    /** Conquistas do aluno logado (grava os níveis novos antes de responder). */
    @Transactional
    public AchievementsDTO forStudent(String username) {
        return build(findByUsername(username));
    }

    /** Conquistas de um aluno, vistas pelo professor. */
    @Transactional
    public AchievementsDTO forStudentId(UUID studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new NotFoundException("Aluno não encontrado."));
        return build(student);
    }

    /** Marca como vistas as conquistas novas do aluno (depois de mostrar o aviso). */
    @Transactional
    public void markSeen(String username) {
        achievementRepository.markAllSeen(findByUsername(username).getId());
    }

    /** Atualiza as conquistas no login, para o professor já ver as recentes no painel. */
    @Transactional
    public void sync(String username) {
        studentRepository.findByUserUsername(username).ifPresent(student -> sync(student, metrics(student)));
    }

    /** Conquistas mais recentes de todos os alunos. */
    @Transactional(readOnly = true)
    public List<AchievementsDTO.Recent> recent(int limit) {
        List<AchievementsDTO.Recent> list = new ArrayList<>();
        for (StudentAchievement a : achievementRepository.findRecent(PageRequest.of(0, limit))) {
            AchievementFamily family = AchievementFamily.fromCode(a.getCode());
            if (family == null) {
                continue;
            }
            Student s = a.getStudent();
            String name = (nullToEmpty(s.getFirstName()) + " " + nullToEmpty(s.getLastName())).trim();
            list.add(new AchievementsDTO.Recent(s.getId(), name.isEmpty() ? s.getUser().getUsername() : name,
                    a.getCode(), family.title(), family.icon(), a.getLevel(),
                    AchievementFamily.tierName(a.getLevel()), family.target(a.getLevel()), family.unit(),
                    a.getUnlockedAt()));
        }
        return list;
    }

    record Metrics(Map<AchievementFamily, Long> values, List<StudyCalendar.Week> weeks) {
    }

    Metrics metrics(Student student) {
        LocalDate today = LocalDate.now(clock);
        Set<LocalDate> days = student.getLoggedDays();
        List<StudyCalendar.Week> weeks = StudyCalendar.weeklyGoals(days, today);
        List<ActivitySubmission> submissions = submissionRepository.findByStudentIdOrderBySubmittedAtDesc(student.getId());

        Set<LocalDate> reviewWeeks = new HashSet<>();
        long perfect = 0;
        for (ActivitySubmission s : submissions) {
            if (s.getStatus() == SubmissionStatus.GRADED && s.getMaxScore() != null && s.getMaxScore() > 0
                    && s.getScore() != null && s.getScore() >= s.getMaxScore()) {
                perfect++;
            }
            if (Boolean.TRUE.equals(s.getActivity().getWeeklyReview()) && s.getSubmittedAt() != null) {
                reviewWeeks.add(StudyCalendar.weekStart(s.getSubmittedAt().toLocalDate()));
            }
        }
        long points = pointsService.ranking().stream()
                .filter(p -> p.studentId().equals(student.getId()))
                .mapToLong(p -> p.totalPoints())
                .findFirst().orElse(0);

        Map<AchievementFamily, Long> values = new EnumMap<>(AchievementFamily.class);
        values.put(AchievementFamily.STREAK, (long) Math.max(StudyCalendar.longestStreak(days),
                student.getStreak() == null ? 0 : student.getStreak()));
        values.put(AchievementFamily.STUDY_DAYS, (long) days.size());
        values.put(AchievementFamily.WEEKLY_GOAL, weeks.stream().filter(StudyCalendar.Week::achieved).count());
        values.put(AchievementFamily.POINTS, Math.max(0, points));
        values.put(AchievementFamily.SUBMISSIONS, (long) submissions.size());
        values.put(AchievementFamily.PERFECT, perfect);
        values.put(AchievementFamily.CONTENTS, progressRepository.countByStudentIdAndCompletedTrue(student.getId()));
        values.put(AchievementFamily.PLANS, assignmentStudentRepository.countByStudentIdAndCompletedTrue(student.getId()));
        values.put(AchievementFamily.WEEKLY_REVIEW, (long) reviewWeeks.size());
        return new Metrics(values, weeks);
    }

    /** Grava os níveis alcançados que ainda não estavam registrados. Níveis já gravados nunca são removidos. */
    int sync(Student student, Metrics metrics) {
        List<StudentAchievement> existing = achievementRepository.findByStudentIdOrderByUnlockedAtDescLevelDesc(student.getId());
        Set<String> keys = new HashSet<>();
        existing.forEach(a -> keys.add(a.getCode() + ":" + a.getLevel()));
        LocalDateTime now = LocalDateTime.now(clock);
        int created = 0;
        for (Map.Entry<AchievementFamily, Long> e : metrics.values().entrySet()) {
            int level = e.getKey().levelFor(e.getValue());
            for (int l = 1; l <= level; l++) {
                if (keys.add(e.getKey().name() + ":" + l)) {
                    created += achievementRepository.insertIfAbsent(student.getId(), e.getKey().name(), l, now);
                }
            }
        }
        return created;
    }

    private AchievementsDTO build(Student student) {
        Metrics metrics = metrics(student);
        sync(student, metrics);
        List<StudentAchievement> rows = achievementRepository.findByStudentIdOrderByUnlockedAtDescLevelDesc(student.getId());

        // Nível exibido = maior nível gravado (conquistas não se perdem, mesmo se o valor cair, ex.: pontos).
        Map<AchievementFamily, Integer> stored = new EnumMap<>(AchievementFamily.class);
        for (StudentAchievement a : rows) {
            AchievementFamily f = AchievementFamily.fromCode(a.getCode());
            if (f != null) {
                stored.merge(f, a.getLevel(), Math::max);
            }
        }

        List<AchievementsDTO.Family> families = new ArrayList<>();
        int totalLevels = 0;
        for (AchievementFamily f : AchievementFamily.values()) {
            long value = metrics.values().getOrDefault(f, 0L);
            int level = Math.max(f.levelFor(value), stored.getOrDefault(f, 0));
            totalLevels += level;
            families.add(new AchievementsDTO.Family(f.name(), f.title(), f.description(), f.unit(), f.icon(), value,
                    level, AchievementFamily.tierName(level), f.target(level), f.target(level + 1), level + 1,
                    AchievementFamily.tierName(level + 1)));
        }

        List<AchievementsDTO.Unlocked> unlocked = new ArrayList<>();
        for (StudentAchievement a : rows) {
            AchievementFamily f = AchievementFamily.fromCode(a.getCode());
            if (f != null) {
                unlocked.add(new AchievementsDTO.Unlocked(a.getId(), a.getCode(), f.title(), f.icon(), a.getLevel(),
                        AchievementFamily.tierName(a.getLevel()), f.target(a.getLevel()), f.unit(),
                        a.getUnlockedAt(), Boolean.TRUE.equals(a.getSeen())));
            }
        }

        StudyCalendar.Week week = metrics.weeks().get(metrics.weeks().size() - 1);
        AchievementsDTO.WeeklyGoal goal = new AchievementsDTO.WeeklyGoal(week.start(), week.goal(), week.done(),
                week.achieved(), metrics.values().get(AchievementFamily.WEEKLY_GOAL));
        return new AchievementsDTO(totalLevels, goal, families, unlocked);
    }

    private Student findByUsername(String username) {
        return studentRepository.findByUserUsername(username)
                .orElseThrow(() -> new NotFoundException("Aluno não encontrado."));
    }

    private static String nullToEmpty(String value) {
        return value == null ? "" : value;
    }
}
