package tn.esprit.projet_pi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EntityScan(basePackages = "tn.esprit.projet_pi.Entities")
@EnableScheduling
public class ProjetPiApplication {

    public static void main(String[] args) {
        SpringApplication.run(ProjetPiApplication.class, args);
    }
}