package com.citewise.chat.service;

import com.citewise.chat.dto.ChatRequest;
import com.citewise.retrieval.dto.SearchRequest;
import com.citewise.retrieval.dto.SearchResult;
import com.citewise.retrieval.service.RetrievalService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ChatServiceTest {
    private RetrievalService retrievalService;
    private GeminiClient geminiClient;
    private ChatService chatService;

    @BeforeEach
    void setUp() {
        retrievalService = mock(RetrievalService.class);
        geminiClient = mock(GeminiClient.class);
        chatService = new ChatService(retrievalService, geminiClient);
    }

    @Test
    void returnsInsufficientEvidenceWithoutCallingGeminiWhenNothingMatches() {
        when(retrievalService.search(any(SearchRequest.class))).thenReturn(List.of());

        var response = chatService.ask(new ChatRequest("What is my name?", List.of(), 5));

        assertFalse(response.grounded());
        assertTrue(response.citations().isEmpty());
        assertTrue(response.answer().contains("couldn't find enough"));
        verifyNoInteractions(geminiClient);
    }

    @Test
    void generatesAnswerAndMapsRetrievedEvidenceToCitation() {
        SearchResult result = new SearchResult(
                10L, 2L, "profile.txt", 1, "My name is Prakash Chakali.", 1.25);
        when(retrievalService.search(any(SearchRequest.class))).thenReturn(List.of(result));
        when(geminiClient.generateAnswer(anyString())).thenReturn("Your name is Prakash Chakali. [S1]");

        var response = chatService.ask(new ChatRequest("What is my name?", List.of(2L), 5));

        assertTrue(response.grounded());
        assertEquals("Your name is Prakash Chakali. [S1]", response.answer());
        assertEquals(1, response.citations().size());
        assertEquals("S1", response.citations().get(0).sourceId());
        assertEquals("profile.txt", response.citations().get(0).filename());
        assertEquals(1, response.citations().get(0).pageNumber());
        verify(geminiClient, times(1)).generateAnswer(contains("My name is Prakash Chakali."));
    }
}
