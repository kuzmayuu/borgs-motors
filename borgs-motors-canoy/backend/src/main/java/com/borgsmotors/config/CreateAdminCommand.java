package com.borgsmotors.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ApplicationContext;
import org.springframework.stereotype.Component;

import com.borgsmotors.service.AuthService;

/**
 * Creates an admin, or sets a new password if the username exists, then stops. Run once:
 *   mvnw.cmd spring-boot:run -Dspring-boot.run.arguments="--create-admin=kazt --password=YourPassword123"
 * Only a BCrypt hash of the password is saved.
 */
@Component
public class CreateAdminCommand implements ApplicationRunner {
    private final AuthService auth;
    private final ApplicationContext context;

    public CreateAdminCommand(AuthService auth, ApplicationContext context) {
        this.auth = auth;
        this.context = context;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!args.containsOption("create-admin")) {
            return;
        }
        String username = first(args, "create-admin").trim();
        String password = first(args, "password");
        int code = 0;
        if (username.isEmpty() || username.length() > 50) {
            System.out.println("Usage: --create-admin=<username> --password=<password>");
            code = 1;
        } else if (password.length() < 8) {
            System.out.println("Use a password with at least 8 characters.");
            code = 1;
        } else {
            auth.saveAdmin(username, password);
            System.out.println("Admin '" + username + "' saved.");
        }
        final int exit = code;
        System.exit(SpringApplication.exit(context, () -> exit));
    }

    private static String first(ApplicationArguments args, String name) {
        var values = args.getOptionValues(name);
        return values == null || values.isEmpty() ? "" : values.get(0);
    }
}
