package com.br.intellecti.dto.account;

import jakarta.validation.constraints.NotBlank;

public record PasswordChangeDTO(
        @NotBlank(message = "Informe a senha atual.")
        String currentPassword,
        @NotBlank(message = "Informe a nova senha.")
        String newPassword
) {
}
