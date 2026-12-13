package com.br.intellecti.util;

import java.net.URI;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Links de jogos do Wordwall. O professor pode colar:
 * <ul>
 *     <li>o código de incorporação (Compartilhar → &lt;/&gt; → IFrame): {@code <iframe src="https://wordwall.net/embed/...">};</li>
 *     <li>o link de incorporação: {@code https://wordwall.net/embed/<id>?themeId=..&templateId=..};</li>
 *     <li>um link comum ({@code /resource/<n>/...}, {@code /play/...}) — não dá para incorporar, vira botão "Jogar".</li>
 * </ul>
 */
public final class WordwallUrls {

    private static final Pattern IFRAME_SRC = Pattern.compile("(?i)<iframe[^>]*\\ssrc\\s*=\\s*[\"']([^\"']+)[\"']");
    /** /embed/<id> ou com idioma: /pt/embed/<id>, /es/embed/<id>, /zh-cn/embed/<id>... */
    private static final Pattern EMBED_PATH =
            Pattern.compile("^/(?:[A-Za-z]{2}(?:-[A-Za-z]{2,4})?/)?embed/[A-Za-z0-9]+/?$");

    private WordwallUrls() {
    }

    /** Extrai e valida o link (aceita o código &lt;iframe&gt; inteiro). Devolve {@code null} se não for do Wordwall. */
    public static String normalize(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String value = raw.trim();
        Matcher iframe = IFRAME_SRC.matcher(value);
        if (iframe.find()) {
            value = iframe.group(1).trim();
        }
        value = value.replace("&amp;", "&");
        if (value.startsWith("//")) {
            value = "https:" + value;
        } else if (!value.matches("(?i)^https?://.*")) {
            value = "https://" + value;
        }
        try {
            URI uri = URI.create(value);
            String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
            if (!host.equals("wordwall.net") && !host.equals("www.wordwall.net")) {
                return null;
            }
            if (uri.getPath() == null || uri.getPath().length() <= 1) {
                return null;
            }
            return "https://wordwall.net" + uri.getRawPath() + (uri.getRawQuery() == null ? "" : "?" + uri.getRawQuery());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    /** O link (já normalizado) pode ser exibido num iframe? */
    public static boolean isEmbed(String normalizedUrl) {
        if (normalizedUrl == null) {
            return false;
        }
        try {
            return EMBED_PATH.matcher(URI.create(normalizedUrl).getPath()).matches();
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
