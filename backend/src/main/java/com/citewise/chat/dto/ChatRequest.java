package com.citewise.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public record ChatRequest(
        @NotBlank @Size(max = 1000) String query,
        List<Long> documentIds,
        Integer limit
) {}
