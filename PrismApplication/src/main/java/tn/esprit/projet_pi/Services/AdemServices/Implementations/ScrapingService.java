package tn.esprit.projet_pi.Services.AdemServices.Implementations;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.select.Elements;
import org.springframework.stereotype.Service;
import tn.esprit.projet_pi.Entities.AdemEntities.Entreprise;
import tn.esprit.projet_pi.Entities.AdemEntities.Stage;
import tn.esprit.projet_pi.Enums.AdemEnums.TypeStage;


import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

@Service
public class ScrapingService {

    private static final String USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

    private boolean isValidJobTitle(String title) {
        if (title == null || title.length() < 5) return false;
        String lower = title.toLowerCase();
        return !lower.contains("alerte") && 
               !lower.contains("abonner") && 
               !lower.contains("connexion") && 
               !lower.contains("créer") && 
               !lower.contains("télécharger") && 
               !lower.contains("voir plus") &&
               !lower.contains("offres d'emploi");
    }

    /**
     * Scrapes internship offers from multiple sources, combining them.
     */

    public List<Stage> scrapeExternalJobs(String keyword) {
        List<Stage> allStages = new ArrayList<>();
        
        // 1. LinkedIn (Tunisie + Worldwide)
        try {
            allStages.addAll(scrapeLinkedIn(keyword));
        } catch (Exception e) {
            System.err.println("Error scraping LinkedIn: " + e.getMessage());
        }

        // 2. Option Carriere (Tunisie + International)
        try {
            allStages.addAll(scrapeOptionCarriere(keyword));
        } catch (Exception e) {
            System.err.println("Error scraping Option Carriere: " + e.getMessage());
        }

        // 3. Keejob (Tunisie Only)
        try {
            allStages.addAll(scrapeKeejob(keyword));
        } catch (Exception e) {
            System.err.println("Error scraping Keejob: " + e.getMessage());
        }

        return allStages;
    }

    /**
     * Scrapes internship offers from Option Carriere (Optioncarriere.tn)
     */
    public List<Stage> scrapeOptionCarriere(String keyword) {
        List<Stage> stages = new ArrayList<>();
        // Tunisian and International URLs
        String[] urls = {
            String.format("https://www.optioncarriere.tn/recherche/emplois?s=%s&l=tunisie", keyword.replace(" ", "+")),
            String.format("https://www.optioncarriere.com/recherche/emplois?s=%s", keyword.replace(" ", "+"))
        };
        
        for (String url : urls) {
            try {
                System.out.println("Scraping Option Carriere: " + url);
                Document doc = Jsoup.connect(url)
                    .userAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36")
                    .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8")
                    .header("Accept-Language", "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7")
                    .timeout(15000)
                    .get();

            System.out.println("Option Carriere Page Title: " + doc.title());

            // 1. Try JSON-LD first (Standard and robust)
            parseJsonLd(doc, stages, "OPTION_CARRIERE");

                Elements jobItems = doc.select("article, .job, .clickable-card, [data-job-id], .job-listing, a[href*='/offre-emploi/']");
                System.out.println("Fallback Search: Found " + jobItems.size() + " potential items on Option Carriere.");
                for (Element item : jobItems) {
                    try {
                        // If item is just a link, move slightly up or stay there
                        Element container = item.is("a") ? item : item;
                        Element titleElem = item.selectFirst("h2, h3, .title, strong");
                        if (titleElem == null && item.is("a")) titleElem = item; 
                        
                        Element linkElem = item.is("a") ? item : item.selectFirst("a[href*='/offre-emploi/'], a[href*='/job/']");

                        if (titleElem == null || linkElem == null) continue;
                        
                        Stage stage = new Stage();
                        stage.setTitreS(titleElem.text().trim());
                        stage.setCompRequisS(linkElem.attr("abs:href"));

                        Element companyElem = item.selectFirst(".company, .employer, .company_name, span:contains(Entreprise)");
                        Entreprise ent = new Entreprise();
                        ent.setNomE(companyElem != null ? companyElem.text().trim() : "Partner Company");
                        stage.setEntreprise(ent);

                        Element locationElem = item.selectFirst(".location, .locality, .job-location");
                        stage.setLieuS(locationElem != null ? locationElem.text().trim() : "Tunisie");

                        stage.setSource("OPTION_CARRIERE");
                        stage.setDureeS(0);
                        stage.setTypeStage(TypeStage.PFE);
                        stage.setDescriptionS("Consultez l'offre sur Option Carriere pour plus de détails.");

                        stages.add(stage);
                    } catch (Exception e) {}
                }
            } catch (IOException e) {
                System.err.println("Error connecting to Option Carriere: " + e.getMessage());
            }
        }
        return stages;
    }

    /**
     * Scrapes internship offers from Keejob.com (Tunisie only)
     */
    public List<Stage> scrapeKeejob(String keyword) {
        List<Stage> stages = new ArrayList<>();
        // Search URL for Keejob
        String url = String.format("https://www.keejob.com/offres-emploi/?keywords=%s", keyword.replace(" ", "+"));

        try {
            System.out.println("Scraping Keejob: " + url);
            Document doc = Jsoup.connect(url)
                    .userAgent(USER_AGENT)
                    .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8")
                    .header("Accept-Language", "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7")
                    .timeout(15000)
                    .get();

            System.out.println("Keejob Page Title: " + doc.title());

            Elements jobItems = doc.select("div.job-item, div.block-white.relative, .job-listing-item");
            
            if (jobItems.isEmpty()) {
                jobItems = doc.select("a[href*='/offres-emploi/']");
            }
            
            System.out.println("Found " + jobItems.size() + " items on Keejob.");

            for (Element item : jobItems) {
                try {
                    Stage stage = new Stage();
                    
                    Element titleElem = item.is("a") ? item : item.selectFirst("h4 a, .job-title a, a[href*='/offres-emploi/']");
                    if (titleElem != null) {
                        String title = titleElem.text().trim();
                        // Filter out common scraping noise
                        String lowerTitle = title.toLowerCase();
                        if (title.isEmpty() || title.length() < 5 || 
                            lowerTitle.contains("alerte") || 
                            lowerTitle.contains("abonner") || 
                            lowerTitle.contains("connexion") ||
                            lowerTitle.contains("offres d'emploi") ||
                            lowerTitle.contains("créer") ||
                            lowerTitle.contains("télécharger")) {
                            continue;
                        }
                        
                        stage.setTitreS(title);

                        stage.setCompRequisS(titleElem.attr("abs:href"));
                    } else {
                        continue;
                    }

                    Element companyElem = item.selectFirst("a[href*='/entreprises/'], .company-name, .job-company");
                    Entreprise ent = new Entreprise();
                    ent.setNomE(companyElem != null ? companyElem.text().trim() : "Partner Company");
                    stage.setEntreprise(ent);

                    Element locationElem = item.selectFirst(".job-location, span:has(i.fa-map-marker), .locality");
                    stage.setLieuS(locationElem != null ? locationElem.text().trim() : "Tunisia");

                    Element snippetElem = item.selectFirst(".job-description, .job-snippet, p");
                    if (snippetElem != null) {
                        String snippet = snippetElem.text().trim();
                        if (snippet.length() > 200) snippet = snippet.substring(0, 197) + "...";
                        stage.setDescriptionS(snippet);
                    } else {
                        stage.setDescriptionS("Check the listing on Keejob for more details.");
                    }

                    stage.setDureeS(0);
                    stage.setTypeStage(TypeStage.PFE);
                    stage.setSource("KEEJOB");

                    stages.add(stage);
                } catch (Exception e) {
                    System.err.println("Error parsing Keejob job item: " + e.getMessage());
                }
            }

        } catch (IOException e) {
            System.err.println("Error connecting to Keejob: " + e.getMessage());
        }

        return stages;
    }

    /**
     * Scrapes internship offers from LinkedIn Guest Search (Worldwide)
     */
    public List<Stage> scrapeLinkedIn(String keyword) {
        List<Stage> stages = new ArrayList<>();
        // Search URL for LinkedIn Guest Search (Worldwide to include foreign offers)
        String url = String.format("https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=%s&location=Worldwide&start=0", 
                keyword.replace(" ", "%20"));

        try {
            System.out.println("Scraping LinkedIn: " + url);
            Document doc = Jsoup.connect(url)
                    .userAgent(USER_AGENT)
                    .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8")
                    .header("Accept-Language", "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7")
                    .timeout(15000)
                    .get();

            Elements jobItems = doc.select("li");
            
            System.out.println("Found " + jobItems.size() + " items on LinkedIn.");

            for (Element item : jobItems) {
                try {
                    Stage stage = new Stage();
                    
                    Element titleElem = item.selectFirst("h3.base-search-card__title");
                    Element linkElem = item.selectFirst("a.base-card__full-link");
                    
                    if (titleElem != null && linkElem != null) {
                        String title = titleElem.text().trim();
                        if (!isValidJobTitle(title)) continue;
                        stage.setTitreS(title);
                        stage.setCompRequisS(linkElem.attr("abs:href"));
                    } else {

                        continue;
                    }

                    Element companyElem = item.selectFirst("h4.base-search-card__subtitle");
                    Entreprise ent = new Entreprise();
                    ent.setNomE(companyElem != null ? companyElem.text().trim() : "Partner Company");
                    stage.setEntreprise(ent);

                    Element locationElem = item.selectFirst("span.job-search-card__location");
                    stage.setLieuS(locationElem != null ? locationElem.text().trim() : "Tunisie");

                    stage.setDescriptionS("Access the full listing on LinkedIn for more details.");

                    stage.setDureeS(0);
                    stage.setTypeStage(TypeStage.PFE);
                    stage.setSource("LINKEDIN");

                    stages.add(stage);
                } catch (Exception e) {
                    // Silently ignore individual parse errors to avoid crashing the whole scrape
                }
            }
        } catch (IOException e) {
            System.err.println("Error connecting to LinkedIn: " + e.getMessage());
        }
        return stages;
    }

    /**
     * Helper to parse application/ld+json script tags for standard JobPosting data.
     */
    private void parseJsonLd(Document doc, List<Stage> stages, String source) {
        Elements scripts = doc.select("script[type=\"application/ld+json\"]");
        ObjectMapper mapper = new ObjectMapper();

        for (Element script : scripts) {
            try {
                JsonNode root = mapper.readTree(script.html());
                List<JsonNode> nodes = new ArrayList<>();
                if (root.isArray()) {
                    for (JsonNode n : root) nodes.add(n);
                } else {
                    nodes.add(root);
                }

                for (JsonNode node : nodes) {
                    // Check if either node is @type JobPosting, or if it's a @graph containing JobPostings
                    if (node.has("@graph")) {
                        JsonNode graph = node.get("@graph");
                        for (JsonNode g : graph) {
                            if (g.has("@type") && g.get("@type").asText().equals("JobPosting")) {
                                stages.add(mapJsonToStage(g, source));
                            }
                        }
                    } else if (node.has("@type") && node.get("@type").asText().equals("JobPosting")) {
                        stages.add(mapJsonToStage(node, source));
                    }
                }
            } catch (Exception e) {
                // Ignore script parse errors
            }
        }
        if (!stages.isEmpty()) {
            System.out.println("Extracted " + stages.size() + " items using JSON-LD for " + source);
        }
    }

    private Stage mapJsonToStage(JsonNode node, String source) {
        Stage stage = new Stage();
        stage.setTitreS(node.has("title") ? node.get("title").asText() : "Stage");
        stage.setCompRequisS(node.has("url") ? node.get("url").asText() : "#");
        
        Entreprise ent = new Entreprise();
        if (node.has("hiringOrganization")) {
            JsonNode org = node.get("hiringOrganization");
            ent.setNomE(org.has("name") ? org.get("name").asText() : "Partner Company");
        } else {
            ent.setNomE("Partner Company");
        }
        stage.setEntreprise(ent);

        if (node.has("jobLocation")) {
            JsonNode loc = node.get("jobLocation");
            if (loc.has("address")) {
                JsonNode addr = loc.get("address");
                stage.setLieuS(addr.has("addressLocality") ? addr.get("addressLocality").asText() : "Etranger");
            } else {
                stage.setLieuS("Etranger");
            }
        } else {
            stage.setLieuS("Etranger");
        }

        stage.setDescriptionS("Consultez l'offre sur le site source pour plus de détails.");
        stage.setSource(source);
        stage.setDureeS(0);
        stage.setTypeStage(TypeStage.PFE);
        
        return stage;
    }
}

