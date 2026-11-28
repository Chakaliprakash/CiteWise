package com.citewise.retrieval.controller;

import com.citewise.retrieval.dto.SearchRequest;
import com.citewise.retrieval.dto.SearchResult;
import com.citewise.retrieval.service.RetrievalService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/retrieval")
public class RetrievalController {
    private final RetrievalService service;
    public RetrievalController(RetrievalService service) { this.service = service; }

    @PostMapping("/search")
    public List<SearchResult> search(@Valid @RequestBody SearchRequest request) {
        return service.search(request);
    }
}
