package com.br.intellecti.service.achievements;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class AchievementRulesTest {

    @Test
    void targetsContinueForeverAfterTheFixedList() {
        AchievementFamily streak = AchievementFamily.STREAK; // 3, 7, 14, 30, 60, 100, +50
        assertThat(streak.target(1)).isEqualTo(3);
        assertThat(streak.target(6)).isEqualTo(100);
        assertThat(streak.target(7)).isEqualTo(150);
        assertThat(streak.target(20)).isEqualTo(100 + 50 * 14);
        for (AchievementFamily f : AchievementFamily.values()) {
            for (int level = 1; level < 50; level++) {
                assertThat(f.target(level + 1)).as(f + " nível " + level).isGreaterThan(f.target(level));
            }
        }
    }

    @Test
    void levelForValue() {
        AchievementFamily points = AchievementFamily.POINTS; // 50, 100, 250, 500, 1000, 2000, +1000
        assertThat(points.levelFor(0)).isZero();
        assertThat(points.levelFor(49)).isZero();
        assertThat(points.levelFor(50)).isEqualTo(1);
        assertThat(points.levelFor(999)).isEqualTo(4);
        assertThat(points.levelFor(5000)).isEqualTo(9);
    }

    @Test
    void tierNamesBecomeLegendWithRomanNumerals() {
        assertThat(AchievementFamily.tierName(1)).isEqualTo("Bronze");
        assertThat(AchievementFamily.tierName(6)).isEqualTo("Mestre");
        assertThat(AchievementFamily.tierName(7)).isEqualTo("Lenda I");
        assertThat(AchievementFamily.tierName(10)).isEqualTo("Lenda IV");
        assertThat(AchievementFamily.tierName(20)).isEqualTo("Lenda XIV");
    }

    @Test
    void longestStreakIgnoresOrderAndGaps() {
        LocalDate d = LocalDate.of(2027, 3, 1);
        Set<LocalDate> days = Set.of(d, d.plusDays(1), d.plusDays(2), d.plusDays(5), d.plusDays(6));
        assertThat(StudyCalendar.longestStreak(days)).isEqualTo(3);
        assertThat(StudyCalendar.longestStreak(Set.of())).isZero();
    }

    @Test
    void weeklyGoalGrowsWithTheStudentsHabit() {
        LocalDate monday = LocalDate.of(2027, 3, 1);
        Set<LocalDate> days = new HashSet<>();
        // Semana 1: 4 dias; semana 2: 4 dias; semana 3 (atual): 2 dias até agora.
        for (int i = 0; i < 4; i++) days.add(monday.plusDays(i));
        for (int i = 0; i < 4; i++) days.add(monday.plusWeeks(1).plusDays(i));
        days.add(monday.plusWeeks(2));
        days.add(monday.plusWeeks(2).plusDays(1));

        List<StudyCalendar.Week> weeks = StudyCalendar.weeklyGoals(days, monday.plusWeeks(2).plusDays(2));

        assertThat(weeks).hasSize(3);
        assertThat(weeks.get(0).goal()).isEqualTo(2);       // sem histórico: meta mínima
        assertThat(weeks.get(0).achieved()).isTrue();
        assertThat(weeks.get(1).goal()).isEqualTo(5);       // média 4 + 1
        assertThat(weeks.get(1).achieved()).isFalse();
        assertThat(weeks.get(2).goal()).isEqualTo(5);
        assertThat(weeks.get(2).done()).isEqualTo(2);
    }

    @Test
    void weeklyGoalIsCappedAtSevenAndStartsAtTwo() {
        assertThat(StudyCalendar.goalFrom(List.of(7, 7, 7, 7))).isEqualTo(7);
        assertThat(StudyCalendar.goalFrom(List.of(0, 0))).isEqualTo(2);
        assertThat(StudyCalendar.goalFrom(List.of())).isEqualTo(2);
        // Só as 4 últimas semanas contam.
        assertThat(StudyCalendar.goalFrom(List.of(7, 7, 7, 1, 1, 1, 1))).isEqualTo(2);
    }

    @Test
    void noLoginsYieldsCurrentWeekWithMinimumGoal() {
        LocalDate today = LocalDate.of(2027, 3, 4);
        List<StudyCalendar.Week> weeks = StudyCalendar.weeklyGoals(Set.of(), today);
        assertThat(weeks).singleElement().satisfies(w -> {
            assertThat(w.start()).isEqualTo(LocalDate.of(2027, 3, 1));
            assertThat(w.goal()).isEqualTo(2);
            assertThat(w.done()).isZero();
        });
    }
}
