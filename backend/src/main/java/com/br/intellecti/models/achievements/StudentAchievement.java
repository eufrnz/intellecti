package com.br.intellecti.models.achievements;

import com.br.intellecti.models.users.Student;
import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.util.UUID;

/** Um nível de conquista alcançado por um aluno (ex.: STREAK nível 3). */
@Entity
@Table(name = "student_achievement")
public class StudentAchievement {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @Column(nullable = false, length = 40)
    private String code;

    @Column(nullable = false)
    private Integer level;

    @Column(name = "unlocked_at", nullable = false)
    private LocalDateTime unlockedAt;

    @Column(nullable = false)
    private Boolean seen = false;

    public StudentAchievement() {
    }

    public StudentAchievement(Student student, String code, int level, LocalDateTime unlockedAt) {
        this.student = student;
        this.code = code;
        this.level = level;
        this.unlockedAt = unlockedAt;
    }

    public UUID getId() {
        return id;
    }

    public Student getStudent() {
        return student;
    }

    public String getCode() {
        return code;
    }

    public Integer getLevel() {
        return level;
    }

    public LocalDateTime getUnlockedAt() {
        return unlockedAt;
    }

    public Boolean getSeen() {
        return seen;
    }

    public void setSeen(Boolean seen) {
        this.seen = seen;
    }
}
