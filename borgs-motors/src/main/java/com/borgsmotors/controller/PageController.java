package com.borgsmotors.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import com.borgsmotors.config.BorgsProperties;

/**
 * Canoy's module: Home, About Us and Branch Information pages.
 * These pages only show business information, so they do not depend on the
 * product catalog (Go) or the checkout (Repolidon).
 */
@Controller
public class PageController {

    private final BorgsProperties props;

    public PageController(BorgsProperties props) {
        this.props = props;
    }

    @GetMapping("/")
    public String home(Model model) {
        model.addAttribute("branches", props.branches());
        model.addAttribute("categories", props.categories());
        return "home";
    }

    @GetMapping("/about")
    public String about() {
        return "about";
    }

    @GetMapping("/branches")
    public String branches(Model model) {
        model.addAttribute("branches", props.branches());
        return "branches";
    }
}
