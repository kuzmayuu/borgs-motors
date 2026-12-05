package com.borgsmotors;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ApiTests {

    @Autowired
    private MockMvc mvc;

    @Test
    void branchesReturnsThreeBranches() throws Exception {
        mvc.perform(get("/api/branches")).andExpect(status().isOk())
           .andExpect(jsonPath("$.length()").value(3))
           .andExpect(jsonPath("$[0].area").value("Quimpo"));
    }

    @Test
    void businessReturnsAboutAndContacts() throws Exception {
        mvc.perform(get("/api/business")).andExpect(status().isOk())
           .andExpect(jsonPath("$.about.length()").value(3))
           .andExpect(jsonPath("$.contacts.length()").value(4))
           .andExpect(jsonPath("$.email").value("borgs.motorcycleparts@gmail.com"));
    }
}
