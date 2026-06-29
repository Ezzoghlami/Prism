package tn.esprit.projet_pi.Config.MaraneConfig;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import tn.esprit.projet_pi.Entities.MaraneEntities.NotificationUtilisateur;
import tn.esprit.projet_pi.Entities.MaraneEntities.User;
import tn.esprit.projet_pi.Enums.MaraneEnums.Role;
import tn.esprit.projet_pi.Enums.MaraneEnums.UserStatut;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.NotificationUtilisateurRepository;
import tn.esprit.projet_pi.Repositories.MaraneRepositories.UserRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class OAuth2LoginSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final OAuth2AuthorizedClientService authorizedClientService;
    private final UserRepository userRepository;
    private final JWTUtils jwtUtils;

    private static final String FRONTEND_URL = "http://localhost:4200";
    private final NotificationUtilisateurRepository notificationUtilisateurRepository;
    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) throws IOException {

        try {
            String email  = null;
            String nom    = "";
            String prenom = "";
            String provider;

            Object principal = authentication.getPrincipal();

            // =========================
            // GOOGLE (OIDC)
            // =========================
            if (principal instanceof OidcUser oidcUser) {
                provider = "google";
                email    = oidcUser.getEmail();

                String fullName = oidcUser.getFullName();
                log.info("Google fullName: '{}'", fullName);

                if (fullName != null && !fullName.isBlank()) {
                    String[] parts = fullName.trim().split(" ", 2);
                    nom    = parts[0];
                    prenom = parts.length > 1 ? parts[1] : "";
                }
            }

            // =========================
            // GITHUB (OAUTH2)
            // =========================
            else if (principal instanceof OAuth2User oauth2User) {
                provider = "github";
                email    = oauth2User.getAttribute("email");

                String fullName = oauth2User.getAttribute("name");
                log.info("GitHub raw name: '{}', email: '{}'", fullName, email);

                if (fullName != null && !fullName.isBlank()) {
                    String[] parts = fullName.trim().split(" ", 2);
                    nom    = parts[0];
                    prenom = parts.length > 1 ? parts[1] : parts[0];
                }

                if (email == null) {
                    log.info("GitHub email null → fetching from API...");
                    email = fetchGitHubEmail(authentication);
                    log.info("GitHub email after fetch: '{}'", email);
                }

            } else {
                provider = "unknown";
                log.warn("Unknown principal type: {}", principal.getClass().getName());
            }

            // =========================
            // EMAIL VALIDATION
            // =========================
            if (email == null || email.isBlank()) {
                log.warn("OAuth2 login failed: email not found (provider={})", provider);
                response.sendRedirect(FRONTEND_URL + "/login?error=email_not_provided");
                return;
            }

            final String finalEmail    = email.trim().toLowerCase();
            final String finalNom      = nom.isBlank()    ? "GitHub" : nom;
            final String finalPrenom   = prenom.isBlank() ? "User"   : prenom;
            final String finalProvider = provider;

            log.info("OAuth2 success → email='{}' nom='{}' prenom='{}' provider='{}'",
                    finalEmail, finalNom, finalPrenom, finalProvider);

            String oauthPhotoUrl = extractOAuthPhotoUrl(principal);
            if ((oauthPhotoUrl == null || oauthPhotoUrl.isBlank()) && "google".equalsIgnoreCase(provider)) {
                oauthPhotoUrl = fetchGooglePicture(authentication);
            }

            // =========================
            // FIND OR CREATE USER
            // =========================
            User user = userRepository.findFirstByEmailIgnoreCase(finalEmail).orElse(null);

            log.info("User lookup for email: {}", finalEmail);

            // =========================
            // 1. CHECK PROVIDER STRICT
            // =========================
            if (user != null) {

                log.info("Existing user found: id={} provider={}", user.getId(), user.getProvider());

                if (user.getProvider() != null &&
                    !user.getProvider().equalsIgnoreCase(finalProvider)) {

                    log.warn("Provider mismatch: DB='{}' vs Current='{}'",
                            user.getProvider(), finalProvider);

                    response.sendRedirect(FRONTEND_URL +
                            "/login?error=wrong_provider&required=" + user.getProvider());
                    return;
                }
            }

            // =========================
            // 2. CREATE USER ONLY IF NOT EXISTS
            // =========================
            if (user == null) {

                log.info("Creating new OAuth user...");

                User newUser = new User();
                newUser.setEmail(finalEmail);
                newUser.setNom(finalNom);
                newUser.setPrenom(finalPrenom);
                newUser.setProvider(finalProvider);
                newUser.setProviderId(finalEmail);
                newUser.setRole(Role.ETUDIANT);
                newUser.setStatut(UserStatut.PENDING);
                newUser.setPassword("");
                newUser.setPhoneNumber("");
                if (oauthPhotoUrl != null && !oauthPhotoUrl.isBlank()) {
                    newUser.setPhoto(oauthPhotoUrl);
                }

                try {
                    user = userRepository.save(newUser);
                } catch (DataIntegrityViolationException dupEx) {
                    // Handle concurrent OAuth callbacks for same email gracefully.
                    log.warn("Concurrent OAuth create for email '{}': {}", finalEmail, dupEx.getMessage());
                    user = userRepository.findFirstByEmailIgnoreCase(finalEmail).orElse(null);
                    if (user == null) {
                        throw dupEx;
                    }
                }

                log.info("New user created with id={}", user.getId());

                notifyAdmins(user);
            }

            // =========================
            // 3. UPDATE OPTIONAL DATA
            // =========================
            boolean updated = false;

            if (user.getNom() == null || user.getNom().isBlank()) {
                user.setNom(finalNom);
                updated = true;
            }

            if (user.getPrenom() == null || user.getPrenom().isBlank()) {
                user.setPrenom(finalPrenom);
                updated = true;
            }

            if ((user.getPhoto() == null || user.getPhoto().isBlank())
                    && oauthPhotoUrl != null && !oauthPhotoUrl.isBlank()) {
                user.setPhoto(oauthPhotoUrl);
                updated = true;
            }

            if (updated) {
                userRepository.save(user);
            }

            // =========================
            // 4. REDIRECTION LOGIC
            // =========================
            switch (user.getStatut()) {

                case PENDING -> {
                    if (Boolean.TRUE.equals(user.getProfileComplete())) {
                        response.sendRedirect(FRONTEND_URL + "/login?error=email_pending");
                        return;
                    }

                    String token = jwtUtils.generatePendingToken(user);

                    String redirectUrl = FRONTEND_URL + "/oauth-register"
                            + "?token=" + token
                            + "&provider=" + finalProvider
                            + "&photo=" + java.net.URLEncoder.encode(oauthPhotoUrl != null ? oauthPhotoUrl : "", "UTF-8");

                    response.sendRedirect(redirectUrl);
                }

                case ACTIVE -> {
                    String token = jwtUtils.generateToken(user);
                    response.sendRedirect(FRONTEND_URL + "/oauth-callback?token=" + token);
                }

                default -> {
                    response.sendRedirect(FRONTEND_URL + "/login?error=account_disabled");
                }
            }

        } catch (Exception e) {
            log.error("=== OAuth2SuccessHandler CRASHED ===");
            log.error("Exception type : {}", e.getClass().getName());
            log.error("Exception message : {}", e.getMessage());
            log.error("Full stacktrace:", e);

            // Cause racine
            Throwable cause = e;
            while (cause.getCause() != null) {
                cause = cause.getCause();
            }
            log.error("Root cause : {} → {}", cause.getClass().getName(), cause.getMessage());

            response.sendRedirect(FRONTEND_URL + "/login?error=server_error&msg="
                    + java.net.URLEncoder.encode(e.getMessage() != null ? e.getMessage() : "unknown", "UTF-8"));
        }
    }

    private void notifyAdmins(User newUser) {
        try {
            List<User> admins = userRepository.findByRole(Role.ADMIN);
            log.info("OAuth2 notif → {} admin(s) trouvé(s)", admins.size());
            for (User admin : admins) {
                NotificationUtilisateur n = new NotificationUtilisateur();
                n.setUser(admin);
                n.setMessage("Nouvelle inscription OAuth2 : " + newUser.getEmail());
                notificationUtilisateurRepository.save(n);
                log.info("Notif créée pour admin: {}", admin.getEmail());
            }
        } catch (Exception e) {
            log.error("Erreur notif admins OAuth2: {}", e.getMessage());
        }
    }

    private String fetchGitHubEmail(Authentication authentication) {
        try {
            OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;

            OAuth2AuthorizedClient authorizedClient = authorizedClientService.loadAuthorizedClient(
                    oauthToken.getAuthorizedClientRegistrationId(),
                    oauthToken.getName()
            );

            if (authorizedClient == null) {
                log.warn("No authorized client found for GitHub");
                return null;
            }

            String accessToken = authorizedClient.getAccessToken().getTokenValue();

            RestTemplate restTemplate = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.set("Accept", "application/vnd.github+json");
            headers.set("Authorization", "Bearer " + accessToken);

            HttpEntity<Void> entity = new HttpEntity<>(headers);

            ResponseEntity<List> res = restTemplate.exchange(
                    "https://api.github.com/user/emails",
                    HttpMethod.GET,
                    entity,
                    List.class
            );

            List<Map<String, Object>> emails = res.getBody();
            if (emails != null) {
                for (Map<String, Object> mail : emails) {
                    Boolean primary  = (Boolean) mail.get("primary");
                    Boolean verified = (Boolean) mail.get("verified");
                    if (Boolean.TRUE.equals(primary) && Boolean.TRUE.equals(verified)) {
                        return (String) mail.get("email");
                    }
                }
            }

        } catch (Exception e) {
            log.error("GitHub email fetch failed: {}", e.getMessage());
        }

        return null;
    }

    private String fetchGooglePicture(Authentication authentication) {
        try {
            OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;
            OAuth2AuthorizedClient authorizedClient = authorizedClientService.loadAuthorizedClient(
                    oauthToken.getAuthorizedClientRegistrationId(),
                    oauthToken.getName()
            );

            if (authorizedClient == null) {
                return "";
            }

            String accessToken = authorizedClient.getAccessToken().getTokenValue();
            RestTemplate restTemplate = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(accessToken);

            HttpEntity<Void> entity = new HttpEntity<>(headers);
            ResponseEntity<Map> res = restTemplate.exchange(
                    "https://www.googleapis.com/oauth2/v3/userinfo",
                    HttpMethod.GET,
                    entity,
                    Map.class
            );

            Map<String, Object> body = res.getBody();
            if (body != null && body.get("picture") != null) {
                return String.valueOf(body.get("picture"));
            }
        } catch (Exception e) {
            log.warn("Google picture fetch failed: {}", e.getMessage());
        }
        return "";
    }

    private String extractOAuthPhotoUrl(Object principal) {
        if (principal instanceof OidcUser oidcUser) {
            String picture = oidcUser.getPicture();
            if (picture == null || picture.isBlank()) {
                picture = oidcUser.getAttribute("picture");
            }
            if ((picture == null || picture.isBlank()) && oidcUser.getClaims() != null) {
                Object claim = oidcUser.getClaims().get("picture");
                if (claim != null) {
                    picture = String.valueOf(claim);
                }
            }
            return picture;
        }
        if (principal instanceof OAuth2User oauth2User) {
            String avatar = oauth2User.getAttribute("avatar_url");
            if (avatar == null || avatar.isBlank()) {
                avatar = oauth2User.getAttribute("picture");
            }
            return avatar;
        }
        return "";
    }

}