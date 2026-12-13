package com.br.intellecti.repository;

import com.br.intellecti.models.achievements.StudentAchievement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface StudentAchievementRepository extends JpaRepository<StudentAchievement, UUID> {

    List<StudentAchievement> findByStudentIdOrderByUnlockedAtDescLevelDesc(UUID studentId);

    @Query("select a from StudentAchievement a join fetch a.student s join fetch s.user order by a.unlockedAt desc, a.level desc")
    List<StudentAchievement> findRecent(org.springframework.data.domain.Pageable pageable);

    /** Grava um nível; se outra requisição já gravou o mesmo (consultas simultâneas), não faz nada. */
    @Modifying
    @Query(value = """
            insert into student_achievement (id, student_id, code, level, unlocked_at, seen)
            values (gen_random_uuid(), :studentId, :code, :level, :unlockedAt, false)
            on conflict (student_id, code, level) do nothing
            """, nativeQuery = true)
    int insertIfAbsent(@Param("studentId") UUID studentId, @Param("code") String code, @Param("level") int level,
                       @Param("unlockedAt") java.time.LocalDateTime unlockedAt);

    @Modifying
    @Query("update StudentAchievement a set a.seen = true where a.student.id = :studentId and a.seen = false")
    int markAllSeen(@Param("studentId") UUID studentId);
}
