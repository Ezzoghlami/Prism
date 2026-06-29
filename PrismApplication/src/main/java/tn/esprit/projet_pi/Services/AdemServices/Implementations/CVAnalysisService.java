package tn.esprit.projet_pi.Services.AdemServices.Implementations;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.languagetool.Language;
import org.languagetool.Languages;
import org.languagetool.JLanguageTool;
import org.languagetool.rules.RuleMatch;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.*;

@Service
public class CVAnalysisService {

    public CVAnalysisService() {
    }

    // ============================
    // MAIN
    // ============================
    public Map<String, Object> analyzeCV(MultipartFile file) throws IOException {
        try {
            String rawText = extractTextFromPDF(file);
            String text = normalizeText(rawText);
            String lang = detectLanguage(text);

            List<Map<String, String>> errors = checkGrammar(text, lang);
            
            // ✅ Moteur de Conseils Réels (Basé sur le contenu métier)
            String aiSuggestions = generateExpertAdvice(text, lang);

            int score = calculateScore(text, errors);

            Map<String, Object> result = new HashMap<>();
            result.put("score", score);
            result.put("errors", errors);
            result.put("aiSuggestions", aiSuggestions);
            result.put("language", lang);

            return result;

        } catch (Throwable t) {
            t.printStackTrace();
            throw new RuntimeException("Erreur Analyse : " + t.getMessage());
        }
    }

    // ============================
    // TEXT NORMALIZATION
    // ============================
    private String normalizeText(String text) {
        if (text == null) return "";
        return text.replaceAll("\\s+", " ").trim();
    }

    // ============================
    // PDF → TEXT
    // ============================
    private String extractTextFromPDF(MultipartFile file) throws IOException {
        try (PDDocument document = Loader.loadPDF(file.getBytes())) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            return stripper.getText(document);
        }
    }

    // ============================
    // LANGUAGE DETECTION
    // ============================
    private String detectLanguage(String text) {
        String lower = text.toLowerCase();

        int fr = countMatches(lower, new String[]{"le", "la", "les", "est", "une", "formation", "compétences"});
        int en = countMatches(lower, new String[]{"the", "with", "is", "education", "skills", "experience"});

        return fr >= en ? "fr" : "en";
    }

    private int countMatches(String text, String[] words) {
        int count = 0;
        for (String w : words) {
            if (text.contains(w)) count++;
        }
        return count;
    }

    // ============================
    // GRAMMAR CHECK
    // ============================
    private List<Map<String, String>> checkGrammar(String text, String lang) {
        List<Map<String, String>> list = new ArrayList<>();
        if (text == null || text.trim().isEmpty()) return list;

        try {
            Language language = Languages.getLanguageForShortCode(lang);
            JLanguageTool tool = new JLanguageTool(language);
            String analysisText = text.length() > 5000 ? text.substring(0, 5000) : text;
            List<RuleMatch> matches = tool.check(analysisText);

            for (RuleMatch m : matches) {
                Map<String, String> error = new HashMap<>();
                String category = m.getRule().getCategory().getId().toString().toUpperCase();
                
                if (category.contains("TYPOS") || category.contains("SPELLING")) {
                    error.put("type", lang.equals("fr") ? "Orthographe" : "Spelling");
                } else {
                    error.put("type", lang.equals("fr") ? "Grammaire" : "Grammar");
                }

                error.put("message", m.getMessage());
                List<String> suggestions = m.getSuggestedReplacements();
                error.put("suggestion", !suggestions.isEmpty() ? suggestions.get(0) : "Vérifier");
                
                int start = m.getFromPos();
                int end = m.getToPos();
                error.put("context", analysisText.substring(Math.max(0, start - 20), Math.min(analysisText.length(), end + 20)));
                list.add(error);
            }
        } catch (Throwable t) {
            System.err.println("LanguageTool Error: " + t.getMessage());
        }
        return list;
    }

    // ============================
    // SCORE
    // ============================
    private int calculateScore(String text, List<Map<String, String>> errors) {
        int score = 100;
        score -= Math.min(errors.size() * 5, 50);
        String lower = text.toLowerCase();
        if (!lower.contains("expérience") && !lower.contains("experience")) score -= 10;
        if (!lower.contains("formation") && !lower.contains("education")) score -= 10;
        if (!lower.contains("@")) score -= 10;
        return Math.max(0, score);
    }

    // ============================
    // EXPERT ADVICE ENGINE — DEEP ANALYSIS
    // ============================
    private String generateExpertAdvice(String text, String lang) {
        List<String> conseils = new ArrayList<>();
        String lower = text.toLowerCase();
        boolean isFr = lang.equals("fr");

        // ════════════════════════════════════════
        // 1. IDENTITÉ & CONTACT
        // ════════════════════════════════════════
        if (!lower.contains("@")) {
            conseils.add(isFr
                ? "Votre adresse e-mail est introuvable dans le CV — c'est la première information qu'un recruteur cherche pour vous contacter."
                : "Your email address is missing — it's the first thing a recruiter looks for to contact you.");
        }
        boolean hasPhone = text.matches("(?s).*\\+?[0-9][0-9 \\-\\.]{7,}[0-9].*");
        if (!hasPhone) {
            conseils.add(isFr
                ? "Aucun numéro de téléphone détecté. Ajoutez un numéro mobile accessible pour maximiser vos chances de rappel."
                : "No phone number detected. Add a reachable mobile number to maximize your callback chances.");
        }
        if (!lower.contains("linkedin.com/in/") && !lower.contains("linkedin.com/in")) {
            conseils.add(isFr
                ? "Lien LinkedIn absent : 87% des recruteurs vérifient votre profil LinkedIn avant l'entretien — incluez l'URL complète de votre profil."
                : "LinkedIn profile URL missing: 87% of recruiters check your LinkedIn before interviews — include the full profile URL.");
        }

        // ════════════════════════════════════════
        // 2. TITRE & ACCROCHE PROFESSIONNELLE
        // ════════════════════════════════════════
        boolean hasSummary = lower.contains("profil") || lower.contains("objectif") || lower.contains("à propos")
                || lower.contains("summary") || lower.contains("about me") || lower.contains("objective");
        if (!hasSummary) {
            conseils.add(isFr
                ? "Absence de résumé professionnel : Une accroche de 3 à 4 lignes en haut du CV expliquant qui vous êtes, votre spécialité et votre objectif augmente votre taux de sélection de 40%."
                : "Missing professional summary: A 3-4 line pitch at the top of your CV explaining who you are, your specialty and your goal increases your selection rate by 40%.");
        }
        if (lower.contains("curriculum vitae") || lower.contains("cv de ")) {
            conseils.add(isFr
                ? "Le titre générique 'Curriculum Vitae' est obsolète. Remplacez-le par votre nom complet suivi du poste visé, par exemple : 'Mohamed Ben Ali — Développeur Full Stack Java/Angular'."
                : "The generic title 'Curriculum Vitae' is outdated. Replace it with your full name and target position, e.g., 'John Doe — Full Stack Developer Java/Angular'.");
        }

        // ════════════════════════════════════════
        // 3. EXPÉRIENCES & RÉALISATIONS CHIFFRÉES
        // ════════════════════════════════════════
        boolean hasExperience = lower.contains("expérience") || lower.contains("experience") || lower.contains("stage") || lower.contains("internship");
        if (!hasExperience) {
            conseils.add(isFr
                ? "Section Expériences introuvable : Même un stage de courte durée, un projet académique en entreprise ou du bénévolat constituent une expérience professionnelle valide à mentionner."
                : "Experience section not found: Even short internships, academic company projects, or volunteering count as valid professional experience.");
        }
        boolean hasNumbers = text.matches("(?s).*\\b(\\d+\\s*%|\\d+\\s*(utilisateurs|clients|projets|heures|jours|semaines|mois|membres|personnes|users|projects|hours|days|weeks|months|members|people)).*");
        if (!hasNumbers) {
            conseils.add(isFr
                ? "Vos descriptions de missions manquent de chiffres concrets. Les recruteurs sont sensibles aux résultats mesurables : ex. 'Développé une API REST servant 500+ utilisateurs' ou 'Réduit le temps de chargement de 35%'."
                : "Your job descriptions lack concrete figures. Recruiters respond to measurable results: e.g. 'Built a REST API serving 500+ users' or 'Reduced load time by 35%'.");
        }
        boolean hasActionVerbs = lower.contains("développ") || lower.contains("conçu") || lower.contains("réalisé")
                || lower.contains("implémenté") || lower.contains("déployé") || lower.contains("optimisé")
                || lower.contains("built") || lower.contains("designed") || lower.contains("implemented")
                || lower.contains("deployed") || lower.contains("optimized") || lower.contains("led");
        if (!hasActionVerbs) {
            conseils.add(isFr
                ? "Vos descriptions de postes sont trop passives. Débutez chaque point par un verbe d'action fort : 'Conçu', 'Développé', 'Optimisé', 'Déployé', 'Dirigé', 'Intégré'."
                : "Your job descriptions are too passive. Start each bullet with a strong action verb: 'Built', 'Designed', 'Optimized', 'Deployed', 'Led', 'Integrated'.");
        }

        // ════════════════════════════════════════
        // 4. FORMATION
        // ════════════════════════════════════════
        boolean hasEducation = lower.contains("formation") || lower.contains("diplôme") || lower.contains("licence")
                || lower.contains("master") || lower.contains("ingénieur") || lower.contains("baccalauréat")
                || lower.contains("education") || lower.contains("degree") || lower.contains("bachelor") || lower.contains("university");
        if (!hasEducation) {
            conseils.add(isFr
                ? "Aucune section Formation détectée. Mentionnez votre diplôme, établissement, année d'obtention et spécialité — c'est obligatoire pour tout profil étudiant ou junior."
                : "No Education section detected. Mention your degree, institution, graduation year and specialty — mandatory for any student or junior profile.");
        }

        // ════════════════════════════════════════
        // 5. COMPÉTENCES TECHNIQUES — ANALYSE STACK
        // ════════════════════════════════════════
        boolean hasJava   = lower.contains("java");
        boolean hasSpring = lower.contains("spring") || lower.contains("spring boot");
        boolean hasPython = lower.contains("python");
        boolean hasJS     = lower.contains("javascript") || lower.contains("js");
        boolean hasTS     = lower.contains("typescript");
        boolean hasAngular= lower.contains("angular");
        boolean hasReact  = lower.contains("react");
        boolean hasVue    = lower.contains("vue");
        boolean hasDocker = lower.contains("docker");
        boolean hasGit    = lower.contains("git");
        boolean hasSQL    = lower.contains("sql") || lower.contains("mysql") || lower.contains("postgresql") || lower.contains("database");
        boolean hasCloud  = lower.contains("aws") || lower.contains("azure") || lower.contains("gcp") || lower.contains("cloud");
        boolean hasTests  = lower.contains("junit") || lower.contains("test") || lower.contains("jest") || lower.contains("pytest");
        boolean hasAgile  = lower.contains("agile") || lower.contains("scrum") || lower.contains("kanban") || lower.contains("jira");

        if (hasJava && !hasSpring) {
            conseils.add(isFr
                ? "Profil Java sans Spring Boot : Spring Boot est devenu le standard industriel pour les projets Java en entreprise — ajoutez-le si vous l'avez utilisé, ou formez-vous via spring.io."
                : "Java profile without Spring Boot: Spring Boot is the industry standard for enterprise Java projects — add it if used, or train at spring.io.");
        }
        if ((hasAngular || hasReact || hasVue) && !hasTS) {
            conseils.add(isFr
                ? "Framework frontend détecté mais TypeScript absent : Tous les projets Angular/React professionnels utilisent TypeScript — mentionnez votre niveau de maîtrise explicitement."
                : "Frontend framework detected but TypeScript missing: All professional Angular/React projects use TypeScript — explicitly state your proficiency level.");
        }
        if (hasPython && !lower.contains("pandas") && !lower.contains("numpy") && !lower.contains("django") && !lower.contains("flask") && !lower.contains("fastapi")) {
            conseils.add(isFr
                ? "Python listé sans écosystème précisé : Indiquez votre domaine d'utilisation (Data Science avec Pandas/NumPy/Scikit-learn, ou Web avec Django/FastAPI) pour cibler votre profil."
                : "Python listed without ecosystem: Specify your use domain (Data Science with Pandas/NumPy, or Web with Django/FastAPI) to sharpen your profile.");
        }
        if (!hasGit) {
            conseils.add(isFr
                ? "Git/GitHub non mentionné : La maîtrise du versioning avec Git est aujourd'hui aussi fondamentale que la programmation elle-même — tout recruteur s'attend à le voir."
                : "Git/GitHub not mentioned: Versioning with Git is as fundamental as programming itself today — every recruiter expects to see it.");
        }
        if (!hasSQL) {
            conseils.add(isFr
                ? "Aucune compétence en base de données détectée. Mentionnez votre maîtrise de SQL, MySQL, PostgreSQL ou MongoDB — les bases de données sont omniprésentes dans les projets réels."
                : "No database skill detected. Mention your SQL, MySQL, PostgreSQL or MongoDB skills — databases are ubiquitous in real projects.");
        }
        if (!hasDocker) {
            conseils.add(isFr
                ? "Docker absent de votre profil : La conteneurisation est désormais exigée dans la majorité des offres de stages techniques — une initiation Docker sur Docker Hub ou Docker Desktop est fortement recommandée."
                : "Docker not in your profile: Containerization is now required in most technical internship offers — a Docker initiation on Docker Hub is strongly recommended.");
        }
        if (!hasTests) {
            conseils.add(isFr
                ? "Tests unitaires non mentionnés : Écrire des tests (JUnit, Jest, Pytest) démontre la rigueur professionnelle — c'est un critère discriminant chez les recruteurs exigeants."
                : "Unit tests not mentioned: Writing tests (JUnit, Jest, Pytest) demonstrates professional rigor — it's a differentiating factor for demanding recruiters.");
        }
        if (!hasAgile) {
            conseils.add(isFr
                ? "Aucune méthodologie agile mentionnée : Scrum et Kanban sont les méthodes de travail dominantes en entreprise — si vous les connaissez, mentionnez-les dans vos compétences ou vos descriptions de projet."
                : "No agile methodology mentioned: Scrum and Kanban dominate enterprise workflows — if you know them, mention them in your skills or project descriptions.");
        }

        // ════════════════════════════════════════
        // 6. PROJETS PERSONNELS & PORTFOLIO
        // ════════════════════════════════════════
        boolean hasGithub   = lower.contains("github.com");
        boolean hasProjects = lower.contains("projet") || lower.contains("project") || lower.contains("portfolio");
        if (!hasGithub && (hasJava || hasPython || hasJS || hasAngular || hasReact)) {
            conseils.add(isFr
                ? "Profil technique sans lien GitHub : Publiez au minimum 2 à 3 projets propres sur GitHub avec un README détaillé — un portfolio en ligne vaut mieux que dix lignes de compétences listées."
                : "Technical profile without GitHub link: Publish at least 2-3 clean projects on GitHub with a detailed README — an online portfolio is worth more than ten lines of listed skills.");
        }
        if (!hasProjects && !hasExperience) {
            conseils.add(isFr
                ? "Ni expériences ni projets détectés : Si vous n'avez pas encore de stage, compensez avec des projets académiques, des challenges en ligne (Hackathons, Kaggle, LeetCode) ou des contributions open source."
                : "Neither experience nor projects detected: If you have no internship yet, compensate with academic projects, online challenges (Hackathons, Kaggle, LeetCode) or open source contributions.");
        }

        // ════════════════════════════════════════
        // 7. LANGUES & CERTIFICATIONS
        // ════════════════════════════════════════
        boolean hasLanguages = lower.contains("anglais") || lower.contains("english") || lower.contains("french")
                || lower.contains("arabe") || lower.contains("arabic") || lower.contains("espagnol") || lower.contains("spanish")
                || lower.contains("b1") || lower.contains("b2") || lower.contains("c1") || lower.contains("toeic") || lower.contains("ielts");
        if (!hasLanguages) {
            conseils.add(isFr
                ? "Section Langues absente : Indiquez votre niveau d'anglais avec un référentiel officiel (B2, C1, TOEIC 750…) — l'anglais professionnel est exigé dans 70% des entreprises tech."
                : "Languages section missing: State your English level with an official reference (B2, C1, TOEIC 750…) — professional English is required in 70% of tech companies.");
        }
        boolean hasCert = lower.contains("certif") || lower.contains("oracle") || lower.contains("microsoft") || lower.contains("aws certified")
                || lower.contains("coursera") || lower.contains("udemy") || lower.contains("google") && lower.contains("certif");
        if (!hasCert) {
            conseils.add(isFr
                ? "Aucune certification externe détectée : Des certifications reconnues (Oracle Java, AWS, Google Cloud, Coursera) boostent significativement votre crédibilité technique aux yeux des recruteurs."
                : "No external certification detected: Recognized certifications (Oracle Java, AWS, Google Cloud, Coursera) significantly boost your technical credibility with recruiters.");
        }

        // ════════════════════════════════════════
        // 8. LONGUEUR & FORMAT
        // ════════════════════════════════════════
        if (text.length() < 600) {
            conseils.add(isFr
                ? "CV trop court (moins d'une demi-page de contenu) : Un CV sous-rempli donne l'impression d'un manque de rigueur. Développez chaque expérience avec 2 à 3 points descriptifs précis."
                : "CV too short (less than half a page of content): An under-filled CV gives the impression of lack of rigor. Develop each experience with 2-3 precise descriptive points.");
        }
        if (text.length() > 6000) {
            conseils.add(isFr
                ? "CV potentiellement trop long : Pour un profil étudiant ou junior, un CV d'une seule page bien structurée est nettement préférable. Supprimez les informations redondantes ou anecdotiques."
                : "CV potentially too long: For a student or junior profile, one well-structured page is clearly preferable. Remove redundant or anecdotal information.");
        }

        // ════════════════════════════════════════
        // 9. OPTIMISATION ATS (Applicant Tracking Systems)
        // ════════════════════════════════════════
        boolean hasKeywords = lower.contains("compétences") || lower.contains("skills") || lower.contains("technologies");
        if (!hasKeywords) {
            conseils.add(isFr
                ? "Section 'Compétences' mal structurée ou absente : Les logiciels ATS utilisés par les RH scannent les mots-clés techniques avant même qu'un humain lise votre CV — listez clairement vos technologies."
                : "Missing or poorly structured 'Skills' section: ATS software used by HR scans for technical keywords before any human reads your CV — clearly list your technologies.");
        }

        // ════════════════════════════════════════
        // VERDICT FINAL
        // ════════════════════════════════════════
        if (conseils.isEmpty()) {
            conseils.add(isFr
                ? "Votre CV est bien structuré et complet. Pour aller encore plus loin, personnalisez-le pour chaque offre en adaptant le résumé et les mots-clés techniques à la fiche de poste ciblée."
                : "Your CV is well-structured and complete. To go further, customize it for each application by adapting your summary and technical keywords to the specific job description.");
            conseils.add(isFr
                ? "Pensez à demander un retour à un pair ou à un mentor technique avant d'envoyer votre candidature — un regard extérieur identifie souvent des angles morts."
                : "Consider asking a peer or technical mentor for feedback before submitting — an outside perspective often spots blind spots.");
        }

        StringBuilder result = new StringBuilder();
        result.append(isFr ? "🚀 Analyse experte de votre profil :\n" : "🚀 Expert analysis of your profile:\n");
        for (String c : conseils) {
            result.append(c).append("\n");
        }
        return result.toString().trim();
    }
}