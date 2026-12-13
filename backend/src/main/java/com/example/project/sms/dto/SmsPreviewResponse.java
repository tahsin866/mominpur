package com.example.project.sms.dto;

import lombok.Data;

@Data
public class SmsPreviewResponse {
    private String sampleName;
    private String renderedMessage;
    private int recipientCount;
}
