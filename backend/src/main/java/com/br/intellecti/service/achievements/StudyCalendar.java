package com.br.intellecti.service.achievements;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/** Cálculos sobre os dias de estudo do aluno: maior sequência e metas semanais dinâmicas. */
public final class StudyCalendar {

    /** Meta mínima e máxima de dias de estudo na semana. */
    static final int MIN_WEEKLY_GOAL = 2;
    static final int MAX_WEEKLY_GOAL = 7;
    /** Quantas semanas anteriores entram na média que define a meta. */
    static final int GOAL_HISTORY_WEEKS = 4;

    private StudyCalendar() {
    }

    public static LocalDate weekStart(LocalDate day) {
        return day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /** Maior sequência de dias consecutivos já registrada (nunca diminui, ao contrário do streak atual). */
    public static int longestStreak(Collection<LocalDate> days) {
        int best = 0;
        int current = 0;
        LocalDate previous = null;
        for (LocalDate day : new TreeSet<>(days)) {
            current = previous != null && previous.plusDays(1).equals(day) ? current + 1 : 1;
            best = Math.max(best, current);
            previous = day;
        }
        return best;
    }

    /** Uma semana (segunda a domingo) com a meta que valia nela e quantos dias o aluno estudou. */
    public record Week(LocalDate start, int goal, int done) {
        public boolean achieved() {
            return done >= goal;
        }
    }

    /**
     * Metas semanais dinâmicas, da semana do primeiro acesso até a semana de {@code today}.
     * A meta de cada semana é a média de dias estudados nas 4 semanas anteriores + 1
     * (entre 2 e 7): quem estuda mais recebe metas maiores, quem está voltando recebe metas alcançáveis.
     */
    public static List<Week> weeklyGoals(Set<LocalDate> days, LocalDate today) {
        List<Week> weeks = new ArrayList<>();
        if (days.isEmpty()) {
            weeks.add(new Week(weekStart(today), MIN_WEEKLY_GOAL, 0));
            return weeks;
        }
        TreeSet<LocalDate> sorted = new TreeSet<>(days);
        LocalDate current = weekStart(sorted.first());
        LocalDate last = weekStart(today);
        List<Integer> history = new ArrayList<>();
        while (!current.isAfter(last)) {
            LocalDate end = current.plusDays(7);
            int done = sorted.subSet(current, true, end, false).size();
            weeks.add(new Week(current, goalFrom(history), done));
            history.add(done);
            current = end;
        }
        return weeks;
    }

    static int goalFrom(List<Integer> history) {
        if (history.isEmpty()) {
            return MIN_WEEKLY_GOAL;
        }
        List<Integer> recent = history.subList(Math.max(0, history.size() - GOAL_HISTORY_WEEKS), history.size());
        double avg = recent.stream().mapToInt(Integer::intValue).average().orElse(0);
        return Math.max(MIN_WEEKLY_GOAL, Math.min(MAX_WEEKLY_GOAL, (int) Math.round(avg) + 1));
    }
}
