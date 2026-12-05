package com.borgsmotors.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** General company information, stored as a single row (table: business_info). */
@Entity
@Table(name = "business_info")
public class BusinessInfo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 200)
    private String fullName;

    @Column(nullable = false, length = 200)
    private String tagline;

    @Column(nullable = false, length = 500)
    private String intro;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(length = 150)
    private String email;

    @Column(length = 200)
    private String facebookName;

    @Column(length = 500)
    private String facebookUrl;

    /** About Us text; paragraphs are separated by a blank line. */
    @Column(nullable = false, length = 4000)
    private String about;

    protected BusinessInfo() {
    }

    public BusinessInfo(String name, String fullName, String tagline, String intro, String city,
                        String email, String facebookName, String facebookUrl, String about) {
        this.name = name;
        this.fullName = fullName;
        this.tagline = tagline;
        this.intro = intro;
        this.city = city;
        this.email = email;
        this.facebookName = facebookName;
        this.facebookUrl = facebookUrl;
        this.about = about;
    }

    public Long getId() { return id; }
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
