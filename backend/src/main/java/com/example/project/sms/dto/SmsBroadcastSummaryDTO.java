package com.example.project.sms.dto;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class SmsBroadcastSummaryDTO {
    private Long id;
    private String message;
    private Integer totalRecipients;
    private Integer sentCount;
    private Integer failedCount;
    private String status;
    private String createdBy;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
}
