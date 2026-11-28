package com.citewise.chat.dto;

import java.util.List;

public record ChatResponse(String answer, boolean grounded, List<ChatCitation> citations) {}
