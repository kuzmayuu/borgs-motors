package com.borgsmotors.entity;

import jakarta.persistence.*;

/** Canoy: the company profile (table business_info). */
@Entity
@Table(name = "business_info")
public class BusinessInfo {
    @Id
    private Integer id;
    private String name;
    private String fullName;
    private String tagline;
    private String intro;
    private String city;
    private String email;
    private String facebookName;
    private String facebookUrl;
    @Column(columnDefinition = "TEXT")
    private String about; // paragraphs separated by a blank line

    public Integer getId() { return id; }
    public String getName() { return name; }
    public String getFullName() { return fullName; }
    public String getTagline() { return tagline; }
    public String getIntro() { return intro; }
    public String getCity() { return city; }
    public String getEmail() { return email; }
    public String getFacebookName() { return facebookName; }
    public String getFacebookUrl() { return facebookUrl; }
    public String getAbout() { return about; }
}
