package com.br.intellecti.service.achievements;

/**
 * Famílias de conquistas. Cada família tem níveis infinitos: os primeiros alvos são fixos
 * ({@link #targets}) e, depois do último, o alvo cresce de {@link #step} em {@link #step}.
 * Assim sempre existe uma próxima meta, por mais que o aluno avance.
 */
public enum AchievementFamily {

    STREAK("Sequência de fogo", "Estude vários dias seguidos sem quebrar a sequência.",
            "dias seguidos", "flame", new long[]{3, 7, 14, 30, 60, 100}, 50),
    STUDY_DAYS("Presença", "Acumule dias de estudo na plataforma.",
            "dias de estudo", "calendar", new long[]{5, 10, 25, 50, 100, 150}, 50),
    WEEKLY_GOAL("Meta batida", "Cumpra sua meta semanal de dias de estudo. A meta cresce junto com você.",
            "metas semanais", "target", new long[]{1, 3, 5, 10, 20, 40}, 20),
    POINTS("Colecionador de pontos", "Some pontos em atividades e planos de estudo.",
            "pontos", "star", new long[]{50, 100, 250, 500, 1000, 2000}, 1000),
    SUBMISSIONS("Mão na massa", "Entregue atividades da biblioteca.",
            "atividades entregues", "pen", new long[]{1, 5, 10, 25, 50, 100}, 50),
    PERFECT("Gabaritou", "Tire a nota máxima em uma atividade.",
            "notas máximas", "award", new long[]{1, 3, 5, 10, 25, 50}, 25),
    CONTENTS("Explorador", "Conclua conteúdos dos seus planos de estudo.",
            "conteúdos concluídos", "book", new long[]{5, 15, 30, 60, 100, 200}, 100),
    PLANS("Missão cumprida", "Conclua planos de estudo inteiros.",
            "planos concluídos", "trophy", new long[]{1, 2, 3, 5, 10, 15}, 5),
    WEEKLY_REVIEW("Revisão em dia", "Participe das revisões semanais valendo pontos.",
            "semanas de revisão", "calendar-check", new long[]{1, 4, 8, 12, 26, 52}, 26);

    private static final String[] TIERS = {"Bronze", "Prata", "Ouro", "Platina", "Diamante", "Mestre"};

    private final String title;
    private final String description;
    private final String unit;
    private final String icon;
    private final long[] targets;
    private final long step;

    AchievementFamily(String title, String description, String unit, String icon, long[] targets, long step) {
        this.title = title;
        this.description = description;
        this.unit = unit;
        this.icon = icon;
        this.targets = targets;
        this.step = step;
    }

    /** Valor necessário para alcançar o nível (1, 2, 3, ...). Definido para qualquer nível ≥ 1. */
    public long target(int level) {
        if (level < 1) {
            return 0;
        }
        if (level <= targets.length) {
            return targets[level - 1];
        }
        return targets[targets.length - 1] + step * (level - targets.length);
    }

    /** Maior nível alcançado com o valor informado (0 = nenhum). */
    public int levelFor(long value) {
        int level = 0;
        while (target(level + 1) <= value) {
            level++;
        }
        return level;
    }

    /** Bronze, Prata, Ouro, Platina, Diamante, Mestre e depois Lenda I, Lenda II, ... */
    public static String tierName(int level) {
        if (level < 1) {
            return "";
        }
        if (level <= TIERS.length) {
            return TIERS[level - 1];
        }
        return "Lenda " + roman(level - TIERS.length);
    }

    static String roman(int number) {
        int[] values = {1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1};
        String[] symbols = {"M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"};
        StringBuilder sb = new StringBuilder();
        int n = number;
        for (int i = 0; i < values.length; i++) {
            while (n >= values[i]) {
                sb.append(symbols[i]);
                n -= values[i];
            }
        }
        return sb.toString();
    }

    public String title() {
        return title;
    }

    public String description() {
        return description;
    }

    public String unit() {
        return unit;
    }

    public String icon() {
        return icon;
    }

    public static AchievementFamily fromCode(String code) {
        try {
            return valueOf(code);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
