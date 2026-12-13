package com.br.intellecti.service;

import com.br.intellecti.dto.lessons.request.ContentQuestionRequestDTO;
import com.br.intellecti.dto.lessons.request.ContentRequestDTO;
import com.br.intellecti.exception.BadRequestException;
import com.br.intellecti.models.enums.ContentType;
import com.br.intellecti.models.enums.QuestionType;
import com.br.intellecti.models.lessons.ContentQuestion;
import com.br.intellecti.models.lessons.Contents;
import com.br.intellecti.util.WordwallUrls;
import com.br.intellecti.util.YouTubeUrls;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LessonsContentTest {

    @ParameterizedTest
    @ValueSource(strings = {
            "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            "https://youtube.com/watch?feature=share&v=dQw4w9WgXcQ&t=10s",
            "https://youtu.be/dQw4w9WgXcQ?si=abc",
            "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
            "https://www.youtube.com/shorts/dQw4w9WgXcQ",
            "https://www.youtube.com/embed/dQw4w9WgXcQ",
            "youtube.com/live/dQw4w9WgXcQ"
    })
    void extractsYoutubeIdFromCommonLinks(String url) {
        assertThat(YouTubeUrls.extractId(url)).isEqualTo("dQw4w9WgXcQ");
    }

    @ParameterizedTest
    @ValueSource(strings = {"https://vimeo.com/12345", "https://evil.com/watch?v=dQw4w9WgXcQ", "not a link", ""})
    void rejectsLinksThatAreNotYoutube(String url) {
        assertThat(YouTubeUrls.extractId(url)).isNull();
    }

    @Test
    void videoRequiresValidYoutubeLink() {
        ContentRequestDTO dto = new ContentRequestDTO("Vídeo", "", 1, ContentType.VIDEO, "https://vimeo.com/1", null, null, null);
        assertThatThrownBy(() -> LessonsService.applyContent(new Contents(), dto))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void quizKeepsQuestionsInOrderAndRequiresCorrectOption() {
        Contents content = new Contents();
        LessonsService.applyContent(content, quiz(
                mc("2 + 2?", List.of("3", "4", " "), "4"),
                mc("Capital?", List.of("Rio", "Brasília"), "Brasília")));

        assertThat(content.getType()).isEqualTo(ContentType.QUIZ);
        assertThat(content.getQuestions()).extracting(ContentQuestion::getStatement).containsExactly("2 + 2?", "Capital?");
        assertThat(content.getQuestions().get(0).getOptions()).containsExactly("3", "4");
        assertThat(content.maxQuestionPoints()).isEqualTo(20);

        assertThatThrownBy(() -> LessonsService.applyContent(new Contents(), quiz(mc("x", List.of("a", "b"), "c"))))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> LessonsService.applyContent(new Contents(), quiz()))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void editingQuizReusesExistingQuestionsAndDropsExtraOnes() {
        Contents content = new Contents();
        LessonsService.applyContent(content, quiz(mc("a", List.of("1", "2"), "1"), mc("b", List.of("1", "2"), "2")));
        ContentQuestion first = content.getQuestions().get(0);

        LessonsService.applyContent(content, quiz(mc("a editada", List.of("1", "2", "3"), "3")));

        assertThat(content.getQuestions()).hasSize(1);
        assertThat(content.getQuestions().get(0)).isSameAs(first);
        assertThat(first.getStatement()).isEqualTo("a editada");
        assertThat(first.getCorrectAnswer()).isEqualTo("3");
    }

    @Test
    void switchingTypeClearsDataOfThePreviousType() {
        Contents content = new Contents();
        LessonsService.applyContent(content, quiz(mc("a", List.of("1", "2"), "1")));
        LessonsService.applyContent(content, new ContentRequestDTO("Aula", "resumo", 1, ContentType.LESSON, null,
                "[{\"type\":\"text\"}]", null, null));

        assertThat(content.getQuestions()).isEmpty();
        assertThat(content.getBlocks()).isEqualTo("[{\"type\":\"text\"}]");
        assertThat(content.getVideoUrl()).isNull();
    }

    @Test
    void wordwallAcceptsEmbedCodeAndRejectsOtherSites() {
        String code = "<iframe style=\"max-width:100%\" src=\"https://wordwall.net/embed/0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e?themeId=41&amp;templateId=30\" "
                + "width=\"500\" height=\"380\" frameborder=\"0\" allowfullscreen></iframe>";
        Contents content = new Contents();
        LessonsService.applyContent(content, wordwall(code));
        assertThat(content.getType()).isEqualTo(ContentType.WORDWALL);
        assertThat(content.getExternalUrl())
                .isEqualTo("https://wordwall.net/embed/0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e?themeId=41&templateId=30");
        assertThat(WordwallUrls.isEmbed(content.getExternalUrl())).isTrue();

        assertThat(WordwallUrls.isEmbed(WordwallUrls.normalize(
                "<iframe src=\"https://wordwall.net/es/embed/cd654cb3563844daae5b832aa5aca924?themeId=2&templateId=25\"></iframe>")))
                .isTrue();

        LessonsService.applyContent(content, wordwall("https://wordwall.net/pt/resource/12345678/present-perfect"));
        assertThat(content.getExternalUrl()).isEqualTo("https://wordwall.net/pt/resource/12345678/present-perfect");
        assertThat(WordwallUrls.isEmbed(content.getExternalUrl())).isFalse();

        for (String bad : List.of("https://evil.com/?wordwall.net/embed/abc", "https://wordwall.net.evil.com/embed/abc",
                "<iframe src=\"https://evil.com/embed/x\"></iframe>", "")) {
            assertThatThrownBy(() -> LessonsService.applyContent(new Contents(), wordwall(bad)))
                    .isInstanceOf(BadRequestException.class);
        }
    }

    private static ContentRequestDTO wordwall(String url) {
        return new ContentRequestDTO("Jogo", "", 1, ContentType.WORDWALL, null, null, null, url);
    }

    @Test
    void legacyRequestDefaultsToLesson() {
        Contents content = new Contents();
        LessonsService.applyContent(content, new ContentRequestDTO("Texto", "conteúdo", 2));
        assertThat(content.getType()).isEqualTo(ContentType.LESSON);
        assertThat(content.getContent()).isEqualTo("conteúdo");
    }

    private static ContentRequestDTO quiz(ContentQuestionRequestDTO... questions) {
        return new ContentRequestDTO("Quiz " + UUID.randomUUID(), "", 1, ContentType.QUIZ, null, null, List.of(questions), null);
    }

    private static ContentQuestionRequestDTO mc(String statement, List<String> options, String correct) {
        return new ContentQuestionRequestDTO(statement, QuestionType.MULTIPLE_CHOICE, options, correct, null, 10);
    }
}
