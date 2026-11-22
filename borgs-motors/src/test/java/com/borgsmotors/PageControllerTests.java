package com.borgsmotors;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class PageControllerTests {

    @Autowired
    private MockMvc mvc;

    @Test
    void homePageLoads() throws Exception {
        mvc.perform(get("/")).andExpect(status().isOk())
           .andExpect(content().string(containsString("Borgs")));
    }

    @Test
    void aboutPageLoads() throws Exception {
        mvc.perform(get("/about")).andExpect(status().isOk());
    }

    @Test
    void branchesPageShowsThreeBranches() throws Exception {
        mvc.perform(get("/branches")).andExpect(status().isOk())
           .andExpect(content().string(containsString("Branch 3")));
    }
}
