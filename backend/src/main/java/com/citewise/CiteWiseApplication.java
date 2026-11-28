package com.citewise;

import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ImportResource;

import java.nio.file.Files;
import java.nio.file.Path;

@SpringBootApplication
@ImportResource("classpath:applicationContext.xml")
public class CiteWiseApplication {

    public static void main(String[] args) {
        loadLocalEnvironment();
        SpringApplication.run(CiteWiseApplication.class, args);
    }

    /**
     * Loads a developer's untracked .env file from the repository root or
     * backend directory. Existing OS environment variables take precedence.
     */
    private static void loadLocalEnvironment() {
        Path workingDirectory = Path.of("").toAbsolutePath().normalize();
        Path[] candidates = {
                workingDirectory.resolve(".env"),
                workingDirectory.resolve("..").resolve(".env").normalize()
        };

        for (Path candidate : candidates) {
            if (Files.isRegularFile(candidate)) {
                Dotenv dotenv = Dotenv.configure()
                        .directory(candidate.getParent().toString())
                        .filename(candidate.getFileName().toString())
                        .ignoreIfMissing()
                        .load();

                dotenv.entries().forEach(entry -> {
                    String key = entry.getKey();
                    if (System.getenv(key) == null && System.getProperty(key) == null) {
                        System.setProperty(key, entry.getValue());
                    }
                });
                return;
            }
        }
    }
}