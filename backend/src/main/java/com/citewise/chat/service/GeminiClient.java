package com.citewise.chat.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Component
public class GeminiClient {
    private static final String API_BASE_URL = "https://generativelanguage.googleapis.com";

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;

    public GeminiClient(
            ObjectMapper objectMapper,
            @Value("${citewise.ai.gemini-api-key:}") String apiKey,
            @Value("${citewise.ai.gemini-model:gemini-2.5-flash}") String model) {
        this.restClient = RestClient.builder().baseUrl(API_BASE_URL).build();
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
    }

    public String generateAnswer(String prompt) {
        if (apiKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Gemini is not configured. Add GEMINI_API_KEY to your local .env file and restart the backend.");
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
                    .uri(uriBuilder -> uriBuilder
                            .path("/v1beta/models/{model}:generateContent")
                            .queryParam("key", apiKey)
                            .build(model))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(JsonNode.class);

            JsonNode parts = response == null ? null
                    : response.path("candidates").path(0).path("content").path("parts");
            if (parts == null || !parts.isArray()) {
                String reason = response == null ? "" : response.path("promptFeedback")
                        .path("blockReason").asText("");
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        reason.isBlank()
                                ? "Gemini returned no answer. Try rephrasing your question."
                                : "Gemini could not process this question (" + reason + ").");
            }

            StringBuilder answer = new StringBuilder();
            for (JsonNode part : parts) {
                if (part.hasNonNull("text")) {
                    if (!answer.isEmpty()) answer.append("\n");
                    answer.append(part.get("text").asText());
                }
            }
            if (answer.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Gemini returned an empty answer.");
            }
            return answer.toString().trim();
        } catch (RestClientResponseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Gemini API request failed with HTTP " + exception.getStatusCode().value()
                            + ". Verify your API key, model access, and quota.");
        }
    }
}
