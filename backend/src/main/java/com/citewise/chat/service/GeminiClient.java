package com.citewise.chat.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Component
public class GeminiClient {
    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);
    private static final String API_BASE_URL = "https://generativelanguage.googleapis.com";

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;

    public GeminiClient(ObjectMapper objectMapper,
            @Value("${citewise.ai.gemini-api-key:}") String apiKey,
            @Value("${citewise.ai.gemini-model:gemini-3-flash-preview}") String model) {
        this.restClient = RestClient.builder().baseUrl(API_BASE_URL).build();
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null || model.isBlank() ? "gemini-3-flash-preview" : model.trim();
    }

    public String generateAnswer(String prompt) {
        if (apiKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Gemini is not configured. Add a valid GEMINI_API_KEY to your local .env file and restart the backend.");
        }

        ObjectNode request = objectMapper.createObjectNode();
        ArrayNode contents = request.putArray("contents");
        ObjectNode content = contents.addObject();
        content.put("role", "user");
        content.putArray("parts").addObject().put("text", prompt);
        request.putObject("generationConfig")
                .put("temperature", 0.2)
                .put("maxOutputTokens", 1200);

        try {
            JsonNode response = restClient.post()
                    .uri("/v1beta/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(JsonNode.class);

            JsonNode candidates = response == null ? null : response.path("candidates");
            if (candidates == null || !candidates.isArray() || candidates.isEmpty()) {
                String reason = response == null ? "" :
                        response.path("promptFeedback").path("blockReason").asText("");
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        reason.isBlank()
                                ? "Gemini returned no answer. Check the model configuration or rephrase your question."
                                : "Gemini blocked this request (" + reason + "). Try rephrasing your question.");
            }

            JsonNode parts = candidates.path(0).path("content").path("parts");
            if (!parts.isArray()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Gemini returned an unexpected response. Check the backend logs.");
            }

            StringBuilder answer = new StringBuilder();
            for (JsonNode part : parts) {
                if (part.hasNonNull("text")) {
                    if (!answer.isEmpty()) answer.append("\n");
                    answer.append(part.get("text").asText());
                }
            }
            if (answer.isEmpty()) {
                String finishReason = candidates.path(0).path("finishReason").asText("UNKNOWN");
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Gemini did not return text (reason: " + finishReason + "). Try a different question.");
            }
            return answer.toString().trim();
        } catch (RestClientResponseException exception) {
            int status = exception.getStatusCode().value();
            log.warn("Gemini API returned HTTP {} for model {}. Response body omitted to protect credentials.", status, model);
            String message = switch (status) {
                case 400 -> "Gemini rejected the request (HTTP 400). Verify the API key and model name in .env.";
                case 401, 403 -> "Gemini rejected the API credentials or access (HTTP " + status + "). Create a valid Gemini API key in Google AI Studio and check API access.";
                case 404 -> "Gemini model was not found (HTTP 404). Check GEMINI_MODEL in .env.";
                case 429 -> "Gemini quota or rate limit reached (HTTP 429). Check your Google AI Studio project quota and billing settings.";
                default -> status >= 500
                        ? "Gemini is temporarily unavailable (HTTP " + status + "). Try again shortly."
                        : "Gemini API request failed (HTTP " + status + "). Check the backend configuration.";
            };
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, message);
        } catch (RestClientException exception) {
            log.warn("Could not connect to Gemini API for model {}: {}", model, exception.getClass().getSimpleName());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Could not connect to Gemini. Check your internet connection and try again.");
        }
    }
}