package com.borgsmotors;

import java.util.Arrays;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Borg's Motors API. Start it with:  mvnw spring-boot:run   (Windows: mvnw.cmd spring-boot:run)
 * Then open http://localhost:8080/borgs-api/products
 *
 * How a request flows:
 *   controller/  reads the request, calls a service, sends the JSON answer
 *   service/     business rules: validation, search/filter/pagination, stock checks, login
 *   repository/  reads and saves rows (Spring Data JPA)
 *   entity/      one class per table (Product, Order, Branch, ...)
 *   dto/         the JSON shapes sent to the website
 *   config/      CORS, JSON number format, trailing slashes, admin command
 *   exception/   ApiException + the handler that turns errors into JSON
 */
@SpringBootApplication
public class BorgsApiApplication {
    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(BorgsApiApplication.class);
        if (Arrays.stream(args).anyMatch(a -> a.startsWith("--create-admin"))) {
            app.setWebApplicationType(WebApplicationType.NONE); // just save the admin, no web server
        }
        app.run(args);
    }
}
