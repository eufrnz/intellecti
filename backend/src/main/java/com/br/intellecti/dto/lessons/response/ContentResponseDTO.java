package com.br.intellecti.dto.lessons.response;

import com.br.intellecti.dto.files.AttachmentDTO;
import com.br.intellecti.models.enums.ContentType;

import java.util.List;
import java.util.UUID;

public record ContentResponseDTO(
        UUID id,
        String title,
        String content,
        Integer orderIndex,
        QuestionResponseDTO question,
        List<AttachmentDTO> attachments,
        ContentType type,
        String videoUrl,
        String blocks,
        List<ContentQuestionResponseDTO> questions,
        String externalUrl,
        /** URL pronta para iframe, quando o link é de incorporação. */
        String embedUrl) {
}
