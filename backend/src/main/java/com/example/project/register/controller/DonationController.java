package com.example.project.register.controller;

import com.example.project.register.dto.DonationDTO;
import com.example.project.register.service.DonationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/donations")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001", "http://76.13.183.6", "http://abnayemuminpur26.org", "https://abnayemuminpur26.org"})
public class DonationController {

    @Autowired
    private DonationService donationService;

    @PostMapping("/submit")
    public ResponseEntity<?> submitDonation(@RequestBody DonationDTO donation) {
        try {
            DonationDTO saved = donationService.createDonation(donation);
            return ResponseEntity.ok(saved);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("দুঃখিত, সার্ভারে সমস্যা হয়েছে: " + e.getMessage());
        }
    }

    @GetMapping("/bank-accounts")
    public ResponseEntity<?> getBankAccounts() {
        return ResponseEntity.ok(donationService.getDonationBankAccounts());
    }

    @GetMapping("/all")
    public ResponseEntity<?> getAll() {
        return ResponseEntity.ok(donationService.getAllDonations());
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestParam String status) {
        try {
            return ResponseEntity.ok(donationService.updateStatus(id, status));
        } catch (RuntimeException e) {
            return ResponseEntity.internalServerError().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteDonation(@PathVariable Long id) {
        try {
            donationService.deleteDonation(id);
            return ResponseEntity.ok("অনুদান মুছে ফেলা হয়েছে।");
        } catch (RuntimeException e) {
            return ResponseEntity.internalServerError().body(e.getMessage());
        }
    }
}
