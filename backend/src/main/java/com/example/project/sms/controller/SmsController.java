package com.example.project.sms.controller;

import com.example.project.sms.dto.SmsBroadcastRequest;
import com.example.project.sms.dto.SmsTestSendRequest;
import com.example.project.sms.service.SmsBroadcastService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sms")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001", "http://76.13.183.6", "http://abnayemuminpur26.org", "https://abnayemuminpur26.org"})
public class SmsController {

    @Autowired
    private SmsBroadcastService smsBroadcastService;

    @GetMapping("/preview")
    public ResponseEntity<?> preview(@RequestParam String message) {
        try {
            return ResponseEntity.ok(smsBroadcastService.preview(message));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/test-send")
    public ResponseEntity<?> testSend(@RequestBody SmsTestSendRequest request) {
        try {
            return ResponseEntity.ok(smsBroadcastService.sendTest(request.getPhone(), request.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/broadcast")
    public ResponseEntity<?> broadcast(@RequestBody SmsBroadcastRequest request) {
        try {
            return ResponseEntity.ok(smsBroadcastService.startBroadcast(request.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/broadcast/{id}")
    public ResponseEntity<?> getBroadcast(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(smsBroadcastService.getBroadcast(id));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/broadcasts")
    public ResponseEntity<?> getAllBroadcasts() {
        return ResponseEntity.ok(smsBroadcastService.getAllBroadcasts());
    }
}
