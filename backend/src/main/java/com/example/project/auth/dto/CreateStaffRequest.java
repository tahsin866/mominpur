package com.example.project.auth.dto;

import lombok.Data;

@Data
public class CreateStaffRequest {
    private String name;
    private String email;
    private String password;
    /** ADMIN অথবা VOLUNTEER */
    private String role;
}
