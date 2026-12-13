package com.br.intellecti.util;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Extrai o ID de um vídeo a partir dos formatos comuns de link do YouTube. */
public final class YouTubeUrls {

    private static final Pattern ID_PATTERN = Pattern.compile(
            "^(?:https?://)?(?:www\\.|m\\.|music\\.)?(?:youtube\\.com/(?:watch\\?(?:.*&)?v=|embed/|shorts/|live/|v/)"
                    + "|youtube-nocookie\\.com/embed/|youtu\\.be/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$");

    private YouTubeUrls() {
    }

    /** ID de 11 caracteres do vídeo, ou {@code null} se o link não for do YouTube. */
    public static String extractId(String url) {
        if (url == null) {
            return null;
        }
        Matcher matcher = ID_PATTERN.matcher(url.trim());
        return matcher.matches() ? matcher.group(1) : null;
    }
}
