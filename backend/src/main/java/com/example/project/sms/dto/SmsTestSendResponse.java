package com.example.project.sms.dto;

import lombok.Data;

@Data
public class SmsTestSendResponse {
    private boolean success;
    private String matchedName;
    private String renderedMessage;
    private String errorMessage;
}
