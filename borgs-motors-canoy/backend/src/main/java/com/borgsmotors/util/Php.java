package com.borgsmotors.util;

import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Small helpers for reading loose JSON values the same forgiving way for every endpoint:
 * "3", 3 and 3.0 all count as the number 3; anything else that is not a number counts as 0.
 * (The API was first written in PHP; these keep its behaviour identical.)
 */
public final class Php {
    private static final Pattern NUMERIC = Pattern.compile("^\\s*[+-]?(\\d+(\\.\\d*)?|\\.\\d+)([eE][+-]?\\d+)?\\s*$");
    private static final Pattern LEADING_INT = Pattern.compile("^\\s*[+-]?\\d+");

    private Php() {
    }

    /** A value from a JSON object (Map), or null when it is missing or the input is not an object. */
    public static Object get(Object obj, String key) {
        return obj instanceof Map<?, ?> m ? m.get(key) : null;
    }

    /** Numbers and numeric text like "12" or "1.5" (not booleans). */
    public static boolean isNumeric(Object v) {
        if (v instanceof Number) {
            return true;
        }
        return v instanceof String s && NUMERIC.matcher(s).matches();
    }

    /** Whole number: 3.9 -> 3, "12" -> 12, "12abc" -> 12, "abc" -> 0, true -> 1, null -> 0. */
    public static long toInt(Object v) {
        if (v == null) {
            return 0;
        }
        if (v instanceof Number n) {
            double d = n.doubleValue();
            return Double.isFinite(d) ? (long) d : 0;
        }
        if (v instanceof Boolean b) {
            return b ? 1 : 0;
        }
        if (v instanceof String s) {
            if (NUMERIC.matcher(s).matches()) {
                double d = Double.parseDouble(s.trim());
                return Double.isFinite(d) ? (long) d : 0;
            }
            Matcher m = LEADING_INT.matcher(s);
            return m.find() ? Long.parseLong(m.group().trim().replace("+", "")) : 0;
        }
        if (v instanceof List<?> l) {
            return l.isEmpty() ? 0 : 1;
        }
        if (v instanceof Map<?, ?> m) {
            return m.isEmpty() ? 0 : 1;
        }
        return 0;
    }

    public static double toDouble(Object v) {
        if (v instanceof Number n) {
            return n.doubleValue();
        }
        if (v instanceof String s && NUMERIC.matcher(s).matches()) {
            return Double.parseDouble(s.trim());
        }
        return toInt(v);
    }

    /** Route parameter like {id}: a whole number made only of digits, otherwise 0. */
    public static int id(String s) {
        if (s == null || s.isEmpty() || !s.chars().allMatch(Character::isDigit)) {
            return 0;
        }
        try {
            return Integer.parseInt(s);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    /** True for text made only of digits, like a page number. */
    public static boolean isDigits(String s) {
        return !s.isEmpty() && s.chars().allMatch(Character::isDigit);
    }

    /** Text form of a JSON value: "abc" stays, 5 -> "5", true -> "1", false/null -> "". */
    public static String str(Object v) {
        if (v == null || Boolean.FALSE.equals(v)) {
            return "";
        }
        if (Boolean.TRUE.equals(v)) {
            return "1";
        }
        if (v instanceof Double d && d == Math.rint(d) && !Double.isInfinite(d)) {
            return String.valueOf(d.longValue());
        }
        return v instanceof String s ? s : String.valueOf(v);
    }

    /** "Oils & Fluids" -> "oils-fluids" */
    public static String slug(String s) {
        return s.toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
    }
}
