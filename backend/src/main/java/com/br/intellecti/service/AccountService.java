package com.br.intellecti.service;

import com.br.intellecti.config.springSecurity.TokenService;
import com.br.intellecti.dto.account.AccountDTO;
import com.br.intellecti.dto.account.AccountUpdateDTO;
import com.br.intellecti.dto.account.AccountUpdateResponseDTO;
import com.br.intellecti.dto.account.PasswordChangeDTO;
import com.br.intellecti.exception.BadRequestException;
import com.br.intellecti.exception.ConflictException;
import com.br.intellecti.exception.NotFoundException;
import com.br.intellecti.models.enums.Role;
import com.br.intellecti.models.users.Student;
import com.br.intellecti.models.users.Teacher;
import com.br.intellecti.models.users.User;
import com.br.intellecti.repository.StudentRepository;
import com.br.intellecti.repository.TeacherRepository;
import com.br.intellecti.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** Tela "Minha conta": dados pessoais, usuário, e-mail e troca de senha do usuário logado. */
@Service
public class AccountService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    public AccountService(UserRepository userRepository, StudentRepository studentRepository,
                          TeacherRepository teacherRepository, PasswordEncoder passwordEncoder,
                          TokenService tokenService) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
    }

    @Transactional(readOnly = true)
    public AccountDTO get(UUID userId) {
        return toDTO(findUser(userId));
    }

    @Transactional
    public AccountUpdateResponseDTO update(UUID userId, AccountUpdateDTO dto) {
        User user = findUser(userId);
        String username = dto.username().trim();
        String email = dto.email().trim().toLowerCase();

        if (!username.matches("[A-Za-z0-9._-]+")) {
            throw new BadRequestException("O nome de usuário pode ter apenas letras, números, ponto, hífen e sublinhado.");
        }
        if (!username.equalsIgnoreCase(user.getUsername()) && userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("Este nome de usuário já está em uso.");
        }
        if (!email.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Este e-mail já está cadastrado.");
        }

        String firstName = trimToNull(dto.firstName());
        String lastName = trimToNull(dto.lastName());
        if (user.getRole() == Role.ROLE_STUDENT) {
            if (firstName == null || lastName == null) {
                throw new BadRequestException("Informe nome e sobrenome.");
            }
            Student student = studentRepository.findByUserUsername(user.getUsername())
                    .orElseThrow(() -> new NotFoundException("Aluno não encontrado."));
            student.setFirstName(firstName);
            student.setLastName(lastName);
        } else {
            Teacher teacher = teacherRepository.findByUserUsername(user.getUsername())
                    .orElseThrow(() -> new NotFoundException("Professor não encontrado."));
            teacher.setFirstName(firstName);
            teacher.setLastName(lastName);
        }

        user.setUsername(username);
        user.setEmail(email);
        userRepository.saveAndFlush(user);
        return new AccountUpdateResponseDTO(toDTO(user), tokenService.generateToken(user));
    }

    @Transactional
    public void changePassword(UUID userId, PasswordChangeDTO dto) {
        User user = findUser(userId);
        if (!passwordEncoder.matches(dto.currentPassword(), user.getPassword())) {
            throw new BadRequestException("A senha atual está incorreta.");
        }
        if (dto.currentPassword().equals(dto.newPassword())) {
            throw new BadRequestException("A nova senha deve ser diferente da atual.");
        }
        AuthService.validatePassword(dto.newPassword());
        user.setPassword(passwordEncoder.encode(dto.newPassword()));
        userRepository.save(user);
    }

    private User findUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("Conta não encontrada."));
    }

    private AccountDTO toDTO(User user) {
        String firstName = null;
        String lastName = null;
        if (user.getRole() == Role.ROLE_STUDENT) {
            Student s = studentRepository.findByUserUsername(user.getUsername()).orElse(null);
            if (s != null) {
                firstName = s.getFirstName();
                lastName = s.getLastName();
            }
        } else {
            Teacher t = teacherRepository.findByUserUsername(user.getUsername()).orElse(null);
            if (t != null) {
                firstName = t.getFirstName();
                lastName = t.getLastName();
            }
        }
        return new AccountDTO(user.getUsername(), user.getEmail(), user.getRole().name(), firstName, lastName,
                user.getCreatedAt());
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
