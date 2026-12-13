package com.br.intellecti.controller;

import com.br.intellecti.config.springSecurity.JWTUserData;
import com.br.intellecti.dto.achievements.AchievementsDTO;
import com.br.intellecti.service.achievements.AchievementService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/student/achievements")
@Tag(name = "Conquistas (aluno)")
public class StudentAchievementController {

    private final AchievementService service;

    public StudentAchievementController(AchievementService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Conquistas do aluno logado: níveis (infinitos), próxima meta, meta semanal e histórico")
    public AchievementsDTO mine(@AuthenticationPrincipal JWTUserData user) {
        return service.forStudent(user.username());
    }

    @PostMapping("/seen")
    @Operation(summary = "Marca as conquistas novas como vistas (depois do aviso na tela)")
    public ResponseEntity<Void> seen(@AuthenticationPrincipal JWTUserData user) {
        service.markSeen(user.username());
        return ResponseEntity.noContent().build();
    }
}
