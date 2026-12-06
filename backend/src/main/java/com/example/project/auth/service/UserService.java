package com.example.project.auth.service;

import com.example.project.auth.dto.AuthResponse;
import com.example.project.auth.dto.ChangePasswordRequest;
import com.example.project.auth.dto.CreateStaffRequest;
import com.example.project.auth.dto.LoginRequest;
import com.example.project.auth.dto.RegisterRequest;
import com.example.project.auth.dto.StaffDTO;
import com.example.project.auth.model.User;
import com.example.project.auth.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    public AuthResponse registerUser(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered");
        }

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("USER");

        userRepository.save(user);

        String token = jwtService.generateToken(user.getEmail(), user.getRole());
        return new AuthResponse(user.getId(), user.getName(), user.getEmail(), user.getRole(), token, "Registration successful");
    }

    public AuthResponse loginUser(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Invalid username or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid username or password");
        }

        String token = jwtService.generateToken(user.getEmail(), user.getRole());
        return new AuthResponse(user.getId(), user.getName(), user.getEmail(), user.getRole(), token, "Login successful");
    }

    public String changePassword(ChangePasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new RuntimeException("Current password is incorrect");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        return "Password changed successfully";
    }

    private static final Set<String> VALID_STAFF_ROLES = Set.of("ADMIN", "VOLUNTEER");

    /** Admin panel থেকে ভলান্টিয়ার/অ্যাডমিন অ্যাকাউন্ট তৈরি — ১৬ ডিসেম্বরের বুথ পরিচালনার জন্য। */
    public StaffDTO createStaff(CreateStaffRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new RuntimeException("নাম আবশ্যক।");
        }
        if (request.getEmail() == null || request.getEmail().trim().isEmpty()) {
            throw new RuntimeException("ইউজারনেম/ইমেইল আবশ্যক।");
        }
        if (request.getPassword() == null || request.getPassword().length() < 4) {
            throw new RuntimeException("পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।");
        }
        String role = request.getRole() == null ? "" : request.getRole().trim().toUpperCase();
        if (!VALID_STAFF_ROLES.contains(role)) {
            throw new RuntimeException("role অবশ্যই ADMIN অথবা VOLUNTEER হতে হবে।");
        }
        if (userRepository.existsByEmail(request.getEmail().trim())) {
            throw new RuntimeException("এই ইউজারনেম/ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে।");
        }

        User user = new User();
        user.setName(request.getName().trim());
        user.setEmail(request.getEmail().trim());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(role);
        User saved = userRepository.save(user);

        return new StaffDTO(saved.getId(), saved.getName(), saved.getEmail(), saved.getRole());
    }

    public List<StaffDTO> getAllStaff() {
        return userRepository.findAll().stream()
                .map(u -> new StaffDTO(u.getId(), u.getName(), u.getEmail(), u.getRole()))
                .toList();
    }

    public StaffDTO updateStaffRole(Long id, String newRole) {
        String role = newRole == null ? "" : newRole.trim().toUpperCase();
        if (!VALID_STAFF_ROLES.contains(role)) {
            throw new RuntimeException("role অবশ্যই ADMIN অথবা VOLUNTEER হতে হবে।");
        }
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));
        user.setRole(role);
        User saved = userRepository.save(user);
        return new StaffDTO(saved.getId(), saved.getName(), saved.getEmail(), saved.getRole());
    }

    public void deleteStaff(Long id) {
        if (!userRepository.existsById(id)) {
            throw new RuntimeException("User not found with id: " + id);
        }
        userRepository.deleteById(id);
    }
}
