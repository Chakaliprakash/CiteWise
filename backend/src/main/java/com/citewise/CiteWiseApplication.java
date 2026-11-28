package com.citewise;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ImportResource;

@SpringBootApplication
@ImportResource("classpath:applicationContext.xml")
public class CiteWiseApplication {
    public static void main(String[] args) {
        SpringApplication.run(CiteWiseApplication.class, args);
    }
}
