package com.example.project.register.controller;

import com.example.project.register.service.EventDistributionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/event-distribution")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001", "http://76.13.183.6", "http://abnayemuminpur26.org", "https://abnayemuminpur26.org"})
public class EventDistributionController {

    @Autowired
    private EventDistributionService eventDistributionService;

    @GetMapping("/all")
    public ResponseEntity<?> getAll() {
        return ResponseEntity.ok(eventDistributionService.getFullList());
    }

    @GetMapping("/lookup")
    public ResponseEntity<?> lookup(@RequestParam String phone) {
        try {
            return ResponseEntity.ok(eventDistributionService.lookupByPhone(phone));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/{registrationId}/badge")
    public ResponseEntity<?> distributeBadge(@PathVariable Long registrationId) {
        try {
            return ResponseEntity.ok(eventDistributionService.distributeBadge(registrationId));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/{registrationId}/crest")
    public ResponseEntity<?> distributeCrest(@PathVariable Long registrationId) {
        try {
            return ResponseEntity.ok(eventDistributionService.distributeCrest(registrationId));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/assign-booths")
    public ResponseEntity<?> assignBooths() {
        try {
            return ResponseEntity.ok(eventDistributionService.assignBooths());
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        return ResponseEntity.ok(eventDistributionService.getStats());
    }
}
