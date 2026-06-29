package tn.esprit.projet_pi.Config.AdminInit;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;


@Component
@RequiredArgsConstructor
public class AdminDataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.creation.auto:false}")
    private boolean autoCreateAdmin;

    @Override
    public void run(String... args) throws Exception {
        if (!autoCreateAdmin) {
            return;
        }

        String adminEmail = "admin@prism.tn";
        String adminPassword = "adminPassword123";

        if (userRepository.findByEmail(adminEmail).isEmpty()) {
            User admin = new User();
            admin.setEmail(adminEmail);
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setNom("Admin");
            admin.setPrenom("Super");
            admin.setRole(Role.ADMIN);
            admin.setStatut(UserStatut.ACTIVE);
            admin.setMatricule("AD-INIT-001");
            admin.setSelfRegistered(false);

            userRepository.save(admin);

            System.out.println("======================================================");
            System.out.println("[ADMIN INIT] Default admin account created!");
            System.out.println("[ADMIN INIT] Email: " + adminEmail);
            System.out.println("[ADMIN INIT] Password: " + adminPassword);
            System.out.println("======================================================");
        } else {
            System.out.println("[ADMIN INIT] Admin account already exists. Skipping creation.");
        }
    }
}
