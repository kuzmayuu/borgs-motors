package com.borgsmotors.config;

import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

/**
 * Makes the "business" object available to EVERY page (header/footer fragments),
 * including pages built by the other group members.
 */
@ControllerAdvice
public class GlobalModelAdvice {

    private final BorgsProperties props;

    public GlobalModelAdvice(BorgsProperties props) {
        this.props = props;
    }

    @ModelAttribute("business")
    public BorgsProperties.Business business() {
        return props.business();
    }
}
