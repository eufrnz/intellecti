package com.br.intellecti.service;

import com.br.intellecti.dto.activities.ActivityMapper;
import com.br.intellecti.dto.student.mapper.StudentMapper;
import com.br.intellecti.dto.teacher.StudentDetailDTO;
import com.br.intellecti.dto.teacher.TeacherOverviewDTO;
import com.br.intellecti.exception.NotFoundException;
import com.br.intellecti.models.users.Student;
import com.br.intellecti.service.files.FileStorageService;
import com.br.intellecti.models.activities.Activity;
import com.br.intellecti.models.activities.ActivitySubmission;
import com.br.intellecti.models.enums.StudyPlanStatus;
import com.br.intellecti.models.enums.SubmissionStatus;
import com.br.intellecti.models.lessons.Assignment;
import com.br.intellecti.models.lessons.AssignmentStudent;
import com.br.intellecti.repository.ActivitySubmissionRepository;
import com.br.intellecti.repository.ActivityTopicRepository;
import com.br.intellecti.repository.AssignmentRepository;
import com.br.intellecti.repository.StudentRepository;
import com.br.intellecti.repository.StudyPlanRepository;
import com.br.intellecti.service.activities.PointsService;
import com.br.intellecti.service.activities.WeeklyReviewService;
import com.br.intellecti.service.achievements.AchievementService;
import com.br.intellecti.models.enums.ActivityCategory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.UUID;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class TeacherOverviewService {

    private static final int WEEKS = 8;

    private final StudentRepository studentRepository;
    private final StudyPlanRepository studyPlanRepository;
    private final AssignmentRepository assignmentRepository;
    private final ActivityTopicRepository topicRepository;
    private final ActivitySubmissionRepository submissionRepository;
    private final PointsService pointsService;
    private final StudentMapper studentMapper;
    private final ActivityMapper activityMapper;
    private final FileStorageService fileStorageService;
    private final AchievementService achievementService;
    private final Clock clock;

    public TeacherOverviewService(StudentRepository studentRepository, StudyPlanRepository studyPlanRepository,
                                  AssignmentRepository assignmentRepository, ActivityTopicRepository topicRepository,
                                  ActivitySubmissionRepository submissionRepository, PointsService pointsService,
                                  StudentMapper studentMapper, ActivityMapper activityMapper,
                                  FileStorageService fileStorageService, AchievementService achievementService,
                                  Clock clock) {
        this.studentRepository = studentRepository;
        this.studyPlanRepository = studyPlanRepository;
        this.assignmentRepository = assignmentRepository;
        this.topicRepository = topicRepository;
        this.submissionRepository = submissionRepository;
        this.pointsService = pointsService;
        this.studentMapper = studentMapper;
        this.activityMapper = activityMapper;
        this.fileStorageService = fileStorageService;
        this.achievementService = achievementService;
        this.clock = clock;
    }

    /** Detalhe de um aluno, limitado às atribuições e atividades do professor logado. */
    @Transactional
    public StudentDetailDTO studentDetail(java.util.UUID studentId, String username) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new NotFoundException("Aluno não encontrado."));
        var points = pointsService.ranking().stream()
                .filter(p -> p.studentId().equals(studentId)).findFirst().orElse(null);
        List<StudentDetailDTO.AssignmentRow> assignments = assignmentRepository
                .findByTeacherUserUsernameOrderByDueDateAsc(username).stream()
                .flatMap(a -> a.getStudents().stream())
                .filter(as -> as.getStudent().getId().equals(studentId))
                .map(as -> new StudentDetailDTO.AssignmentRow(as.getId(), as.getAssignment().getStudyPlan().getTitle(),
                        as.getAssignment().getDueDate(), as.getPercentage() == null ? 0 : as.getPercentage(),
                        Boolean.TRUE.equals(as.getCompleted()), as.getGrade()))
                .toList();
        List<ActivitySubmission> subs = submissionRepository
                .findByActivityTopicTeacherUserUsernameOrderBySubmittedAtDesc(username).stream()
                .filter(s -> s.getStudent().getId().equals(studentId))
                .toList();
        var files = fileStorageService.groupBySubmission(subs.stream().map(ActivitySubmission::getId).toList());
        return new StudentDetailDTO(studentMapper.toDTO(student), points, assignments,
                subs.stream().map(s -> activityMapper.toSubmissionDTO(s, files.getOrDefault(s.getId(), List.of()), true)).toList(),
                achievementService.forStudentId(studentId));
    }

    @Transactional(readOnly = true)
    public TeacherOverviewDTO overview(String username) {
        LocalDate today = LocalDate.now(clock);
        var plans = studyPlanRepository.findByTeacherUserUsernameOrderByCreatedAtDesc(username);
        List<Assignment> assignments = assignmentRepository.findByTeacherUserUsernameOrderByDueDateAsc(username);
        List<AssignmentStudent> assignmentStudents = assignments.stream().flatMap(a -> a.getStudents().stream()).toList();
        List<Activity> activities = topicRepository.findByTeacherUserUsernameOrderByTitleAsc(username).stream()
                .flatMap(t -> t.getActivities().stream()).toList();
        List<ActivitySubmission> submissions =
                submissionRepository.findByActivityTopicTeacherUserUsernameOrderBySubmittedAtDesc(username);
        List<ActivitySubmission> graded = submissions.stream()
                .filter(s -> s.getStatus() == SubmissionStatus.GRADED && s.getScore() != null && s.getMaxScore() > 0)
                .toList();

        double avgCompletion = round(assignmentStudents.stream()
                .mapToDouble(as -> as.getPercentage() == null ? 0 : as.getPercentage()).average().orElse(0));
        double avgScore = round(graded.stream()
                .mapToDouble(s -> s.getScore() * 100.0 / s.getMaxScore()).average().orElse(0));

        LocalDate thisWeek = WeeklyReviewService.weekOf(today)[0];
        List<Student> students = studentRepository.findAll();
        long activeThisWeek = students.stream()
                .filter(st -> st.getLastLoginDate() != null && !st.getLastLoginDate().isBefore(thisWeek))
                .count();

        List<TeacherOverviewDTO.WeekPoint> weekly = new ArrayList<>();
        for (int i = WEEKS - 1; i >= 0; i--) {
            LocalDate start = thisWeek.minusWeeks(i);
            LocalDate end = start.plusDays(7);
            List<ActivitySubmission> inWeek = submissions.stream()
                    .filter(s -> !s.getSubmittedAt().toLocalDate().isBefore(start) && s.getSubmittedAt().toLocalDate().isBefore(end))
                    .toList();
            long active = students.stream()
                    .filter(st -> st.getLoggedDays().stream().anyMatch(d -> !d.isBefore(start) && d.isBefore(end)))
                    .count();
            weekly.add(new TeacherOverviewDTO.WeekPoint(start, inWeek.size(),
                    inWeek.stream().filter(s -> s.getStatus() == SubmissionStatus.GRADED).count(), active));
        }

        List<TeacherOverviewDTO.AssignmentProgress> assignmentProgress = assignments.stream()
                .map(a -> new TeacherOverviewDTO.AssignmentProgress(a.getId(), a.getStudyPlan().getTitle(), a.getDueDate(),
                        a.getStudents().size(),
                        round(a.getStudents().stream().mapToDouble(s -> s.getPercentage() == null ? 0 : s.getPercentage()).average().orElse(0)),
                        a.getStudents().stream().filter(s -> Boolean.TRUE.equals(s.getCompleted())).count()))
                .toList();

        Map<Activity, List<ActivitySubmission>> byActivity = graded.stream()
                .collect(Collectors.groupingBy(ActivitySubmission::getActivity));
        List<TeacherOverviewDTO.ActivityDifficulty> hardest = byActivity.entrySet().stream()
                .map(e -> new TeacherOverviewDTO.ActivityDifficulty(e.getKey().getId(), e.getKey().getTitle(),
                        e.getKey().getTopic().getTitle(),
                        round(e.getValue().stream().mapToDouble(s -> s.getScore() * 100.0 / s.getMaxScore()).average().orElse(0)),
                        e.getValue().size()))
                .sorted(Comparator.comparingDouble(TeacherOverviewDTO.ActivityDifficulty::avgPercentage))
                .limit(5)
                .toList();

        List<TeacherOverviewDTO.RecentSubmission> recent = submissions.stream().limit(8)
                .map(s -> new TeacherOverviewDTO.RecentSubmission(s.getId(), s.getActivity().getId(),
                        s.getActivity().getTopic().getId(),
                        (s.getStudent().getFirstName() + " " + s.getStudent().getLastName()).trim(),
                        s.getActivity().getTitle(), s.getStatus().name(), s.getScore(), s.getMaxScore(), s.getSubmittedAt()))
                .toList();

        return new TeacherOverviewDTO(
                studentRepository.count(),
                plans.size(),
                plans.stream().filter(p -> p.getStudyPlanStatus() == StudyPlanStatus.PUBLISHED).count(),
                assignments.size(),
                assignments.stream().filter(a -> !a.getAvailableAt().isAfter(today) && !a.getDueDate().isBefore(today)).count(),
                activities.size(),
                activities.stream().filter(Activity::isPublished).count(),
                submissions.size(),
                submissions.stream().filter(s -> s.getStatus() == SubmissionStatus.SUBMITTED).count(),
                avgCompletion,
                avgScore,
                activeThisWeek,
                weekly,
                assignmentProgress,
                hardest,
                recent,
                pointsService.ranking().stream().limit(5).toList(),
                attention(students, assignmentStudents, today),
                achievementService.recent(8),
                scoreDistribution(graded),
                categories(submissions));
    }

    /** Dias sem acesso a partir dos quais o aluno aparece em "Precisam de atenção". */
    static final int INACTIVE_DAYS = 7;
    /** Diferença (em pontos percentuais) entre o esperado pelo calendário e o progresso real para "atrasado". */
    static final double BEHIND_MARGIN = 30;

    List<TeacherOverviewDTO.AttentionStudent> attention(List<Student> students, List<AssignmentStudent> assignmentStudents,
                                                         LocalDate today) {
        Map<UUID, List<String>> reasons = new LinkedHashMap<>();
        for (Student st : students) {
            if (st.getLastLoginDate() == null) {
                reasons.computeIfAbsent(st.getId(), k -> new ArrayList<>()).add("Ainda não acessou a plataforma");
            } else {
                long days = ChronoUnit.DAYS.between(st.getLastLoginDate(), today);
                if (days >= INACTIVE_DAYS) {
                    reasons.computeIfAbsent(st.getId(), k -> new ArrayList<>()).add("Sem acesso há " + days + " dias");
                }
            }
        }
        for (AssignmentStudent as : assignmentStudents) {
            if (Boolean.TRUE.equals(as.getCompleted())) {
                continue;
            }
            Assignment a = as.getAssignment();
            double pct = as.getPercentage() == null ? 0 : as.getPercentage();
            String title = a.getStudyPlan().getTitle();
            if (a.getDueDate().isBefore(today)) {
                reasons.computeIfAbsent(as.getStudent().getId(), k -> new ArrayList<>())
                        .add("Prazo de \"" + title + "\" encerrado com " + Math.round(pct) + "%");
            } else if (!a.getAvailableAt().isAfter(today)) {
                long total = Math.max(1, ChronoUnit.DAYS.between(a.getAvailableAt(), a.getDueDate()) + 1);
                long elapsed = ChronoUnit.DAYS.between(a.getAvailableAt(), today) + 1;
                double expected = Math.min(100, elapsed * 100.0 / total);
                if (expected - pct >= BEHIND_MARGIN) {
                    reasons.computeIfAbsent(as.getStudent().getId(), k -> new ArrayList<>())
                            .add("Atrasado em \"" + title + "\": " + Math.round(pct) + "% (esperado ~" + Math.round(expected) + "%)");
                }
            }
        }
        Map<UUID, Student> byId = students.stream().collect(Collectors.toMap(Student::getId, s -> s));
        return reasons.entrySet().stream()
                .filter(e -> byId.containsKey(e.getKey()))
                .sorted((x, y) -> Integer.compare(y.getValue().size(), x.getValue().size()))
                .limit(8)
                .map(e -> {
                    Student st = byId.get(e.getKey());
                    String name = ((st.getFirstName() == null ? "" : st.getFirstName()) + " "
                            + (st.getLastName() == null ? "" : st.getLastName())).trim();
                    return new TeacherOverviewDTO.AttentionStudent(st.getId(),
                            name.isEmpty() ? st.getUser().getUsername() : name, st.getLastLoginDate(), e.getValue());
                })
                .toList();
    }

    static List<TeacherOverviewDTO.ScoreBucket> scoreDistribution(List<ActivitySubmission> graded) {
        long[] counts = new long[4];
        for (ActivitySubmission s : graded) {
            double pct = s.getScore() * 100.0 / s.getMaxScore();
            counts[pct < 50 ? 0 : pct < 70 ? 1 : pct < 90 ? 2 : 3]++;
        }
        return List.of(
                new TeacherOverviewDTO.ScoreBucket("0–49%", counts[0]),
                new TeacherOverviewDTO.ScoreBucket("50–69%", counts[1]),
                new TeacherOverviewDTO.ScoreBucket("70–89%", counts[2]),
                new TeacherOverviewDTO.ScoreBucket("90–100%", counts[3]));
    }

    static List<TeacherOverviewDTO.CategoryStats> categories(List<ActivitySubmission> submissions) {
        List<TeacherOverviewDTO.CategoryStats> list = new ArrayList<>();
        for (ActivityCategory category : ActivityCategory.values()) {
            List<ActivitySubmission> inCategory = submissions.stream()
                    .filter(s -> s.getActivity().getTopic().getCategory() == category)
                    .toList();
            double avg = inCategory.stream()
                    .filter(s -> s.getStatus() == SubmissionStatus.GRADED && s.getScore() != null && s.getMaxScore() > 0)
                    .mapToDouble(s -> s.getScore() * 100.0 / s.getMaxScore())
                    .average().orElse(0);
            list.add(new TeacherOverviewDTO.CategoryStats(category.name(), inCategory.size(), round(avg)));
        }
        return list;
    }

    private static double round(double value) {
        return Math.round(value * 10) / 10.0;
    }
}
