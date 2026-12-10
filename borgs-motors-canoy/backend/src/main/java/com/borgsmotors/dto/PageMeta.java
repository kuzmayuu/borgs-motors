package com.borgsmotors.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

/** Pagination info sent with a list: total matches, current page, number of pages, items per page. */
public record PageMeta(int total, int page, int pages, @JsonProperty("per_page") int perPage) {

    /** Keeps the page between 1 and the last page; a missing or non-numeric page means 1. */
    public static PageMeta of(long total, String pageText, int perPage) {
        int pages = (int) Math.max(1, (total + perPage - 1) / perPage);
        int page = 1;
        if (com.borgsmotors.util.Php.isDigits(pageText)) {
            long wanted;
            try {
                wanted = Long.parseLong(pageText);
            } catch (NumberFormatException e) {
                wanted = Long.MAX_VALUE;
            }
            page = (int) Math.min(pages, Math.max(1, wanted));
        }
        return new PageMeta((int) total, page, pages, perPage);
    }

    public int offsetIndex() {
        return page - 1;
    }
}
