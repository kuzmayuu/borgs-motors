package com.borgsmotors.service;

import java.time.Instant;
import java.util.Map;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.borgsmotors.dto.AdminDto;
import com.borgsmotors.entity.Admin;
import com.borgsmotors.exception.ApiException;
import com.borgsmotors.repository.AdminRepository;
import com.borgsmotors.util.Php;
import com.borgsmotors.util.RequestData;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/** Repolidon: admin login with a session cookie. */
@Service
public class AuthService {
    public static final long IDLE_SECONDS = 7200; // logged out after 2 hours without activity
    private final AdminRepository admins;
    private final PasswordEncoder encoder;
    private final String dummyHash; // compared against when the username does not exist

    public AuthService(AdminRepository admins, PasswordEncoder encoder) {
        this.admins = admins;
        this.encoder = encoder;
        this.dummyHash = encoder.encode("not-a-real-password");
    }

    public AdminDto login(Map<String, Object> b, HttpServletRequest request) {
        String username = Php.str(b.get("username")).strip();
        String password = Php.str(b.get("password"));
        if (username.isEmpty() || password.isEmpty()) {
            throw new ApiException(422, "Enter your username and password.");
        }
        Admin admin = admins.findByUsername(username).orElse(null);
        // check a password even for an unknown username, so the reply time does not reveal which usernames exist
        boolean ok = matches(password, admin != null ? admin.getPasswordHash() : dummyHash);
        if (admin == null || !ok) {
            try {
                Thread.sleep(500); // slows down password guessing
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            throw new ApiException(401, "Wrong username or password.");
        }
        HttpSession session = request.getSession(true);
        request.changeSessionId(); // new session id after login
        session.setAttribute("admin_id", admin.getId());
        session.setAttribute("last_seen", Instant.now().getEpochSecond());
        return AdminDto.from(admin);
    }

    public void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    /**
     * Stops with 401 unless an admin is logged in.
     * write = true also demands a JSON request (extra CSRF guard: plain HTML forms cannot send that content type).
     */
    public AdminDto requireAdmin(HttpServletRequest request, boolean write) {
        HttpSession session = request.getSession(false);
        Object id = session == null ? null : session.getAttribute("admin_id");
        if (!(id instanceof Integer adminId)) {
            throw new ApiException(401, "Please log in.");
        }
        long lastSeen = session.getAttribute("last_seen") instanceof Long l ? l : 0;
        if (Instant.now().getEpochSecond() - lastSeen > IDLE_SECONDS) {
            session.invalidate();
            throw new ApiException(401, "Your session expired. Please log in again.");
        }
        Admin admin = admins.findById(adminId).orElse(null);
        if (admin == null) {
            session.invalidate();
            throw new ApiException(401, "Please log in.");
        }
        if (write && !RequestData.isJson(request)) {
            throw new ApiException(415, "Send JSON.");
        }
        session.setAttribute("last_seen", Instant.now().getEpochSecond());
        return AdminDto.from(admin);
    }

    /** Creates the admin, or sets a new password if the username already exists (used by CreateAdminCommand). */
    public void saveAdmin(String username, String rawPassword) {
        String hash = encoder.encode(rawPassword);
        Admin admin = admins.findByUsername(username).orElse(null);
        if (admin == null) {
            admins.save(new Admin(username, hash));
        } else {
            admin.setPasswordHash(hash);
            admins.save(admin);
        }
    }

    private boolean matches(String raw, String hash) {
        try {
            return hash != null && encoder.matches(raw, hash);
        } catch (IllegalArgumentException e) { // e.g. a password longer than BCrypt allows
            return false;
        }
    }
}
