package com.br.intellecti.models.lessons;

import com.br.intellecti.models.enums.ContentType;
import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "contents")
public class Contents {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne
    @JoinColumn(name = "day_id", nullable = false)
    private Days day;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "order_index", nullable = false)
    private Integer orderIndex;

    @OneToOne(mappedBy = "contents",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    private Question question;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ContentType type = ContentType.LESSON;

    @Column(name = "video_url", length = 1000)
    private String videoUrl;

    /** Link do jogo do Wordwall (de preferência o link /embed/ do código de incorporação). */
    @Column(name = "external_url", length = 1000)
    private String externalUrl;

    /** JSON com os blocos da aula; o back-end apenas guarda e devolve. */
    @Column(columnDefinition = "TEXT")
    private String blocks;

    @OneToMany(mappedBy = "content", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("orderIndex ASC")
    private List<ContentQuestion> questions = new ArrayList<>();

    public ContentType getType() {
        return type;
    }

    public void setType(ContentType type) {
        this.type = type;
    }

    public String getVideoUrl() {
        return videoUrl;
    }

    public void setVideoUrl(String videoUrl) {
        this.videoUrl = videoUrl;
    }

    public String getExternalUrl() {
        return externalUrl;
    }

    public void setExternalUrl(String externalUrl) {
        this.externalUrl = externalUrl;
    }

    public String getBlocks() {
        return blocks;
    }

    public void setBlocks(String blocks) {
        this.blocks = blocks;
    }

    public List<ContentQuestion> getQuestions() {
        return questions;
    }

    /** Pontuação máxima do quiz/exercício. */
    public int maxQuestionPoints() {
        return questions.stream().mapToInt(q -> q.getPoints() == null ? 0 : q.getPoints()).sum();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public Days getDay() {
        return day;
    }

    public void setDay(Days day) {
        this.day = day;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public Integer getOrderIndex() {
        return orderIndex;
    }

    public void setOrderIndex(Integer orderIndex) {
        this.orderIndex = orderIndex;
    }

    public Question getQuestion() {
        return question;
    }

    public void setQuestion(Question question) {
        this.question = question;
    }
}