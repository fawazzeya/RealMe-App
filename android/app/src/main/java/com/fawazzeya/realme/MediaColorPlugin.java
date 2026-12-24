package com.fawazzeya.realme;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Privacy-safe song color plugin.
 *
 * Uses only standard music-player metadata broadcasts (no NotificationListenerService
 * and no notification/message/OTP access), so Android does not display sensitive
 * information access warnings.
 */
@CapacitorPlugin(name = "MediaColor")
public class MediaColorPlugin extends Plugin {

    private static final int MAX_FIELD_LEN = 120;

    private static final String[] MEDIA_ACTIONS = new String[] {
        "com.android.music.metachanged",
        "com.android.music.playstatechanged",
        "com.spotify.music.metadatachanged",
        "com.spotify.music.playbackstatechanged",
        "com.htc.music.metachanged",
        "com.sec.android.app.music.metachanged",
        "com.miui.player.metachanged",
        "com.amazon.mp3.metachanged",
        "com.google.android.music.metachanged",
        "com.maxmpz.audioplayer.metachanged"
    };

    private BroadcastReceiver mediaReceiver;
    private volatile JSObject latestMedia = null;
    private String lastSignature = "";

    @Override
    public void load() {
        super.load();
        registerMediaReceiver();
    }

    @Override
    protected void handleOnDestroy() {
        unregisterMediaReceiver();
        super.handleOnDestroy();
    }

    private void registerMediaReceiver() {
        if (mediaReceiver != null) return;
        mediaReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null) return;
                String title = sanitizeText(firstNonEmpty(
                    intent.getStringExtra("track"),
                    intent.getStringExtra("title")
                ));
                String artist = sanitizeText(firstNonEmpty(
                    intent.getStringExtra("artist"),
                    intent.getStringExtra("album_artist")
                ));
                String pkg = sanitizeText(firstNonEmpty(
                    intent.getStringExtra("package"),
                    intent.getPackage()
                ));

                boolean playing = true;
                if (intent.hasExtra("playing")) {
                    playing = intent.getBooleanExtra("playing", true);
                } else if (intent.hasExtra("playstate")) {
                    playing = intent.getBooleanExtra("playstate", true);
                }

                // Ignore playstate updates that don't include a title when we have no active track
                if (title.isEmpty()) {
                    if (latestMedia != null) {
                        JSObject updated = copyWithPlaying(latestMedia, playing);
                        publishTrack(updated);
                    }
                    return;
                }

                int[] palette = derivePalette(title + "|" + artist);
                JSObject out = new JSObject();
                out.put("title", title);
                out.put("artist", artist);
                out.put("packageName", pkg);
                out.put("playing", playing);
                out.put("primary", palette[0]);
                out.put("secondary", palette[1]);
                out.put("tertiary", palette[2]);
                publishTrack(out);
            }
        };

        IntentFilter filter = new IntentFilter();
        for (String action : MEDIA_ACTIONS) {
            filter.addAction(action);
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                getContext().registerReceiver(mediaReceiver, filter, Context.RECEIVER_EXPORTED);
            } else {
                getContext().registerReceiver(mediaReceiver, filter);
            }
        } catch (Exception ignored) {
            mediaReceiver = null;
        }
    }

    private void unregisterMediaReceiver() {
        if (mediaReceiver == null) return;
        try {
            getContext().unregisterReceiver(mediaReceiver);
        } catch (Exception ignored) {}
        mediaReceiver = null;
    }

    private void publishTrack(JSObject track) {
        String sig = track.optString("title", "") + "|" +
            track.optString("artist", "") + "|" +
            track.optBoolean("playing", false) + "|" +
            track.optInt("primary", 0);
        if (sig.equals(lastSignature)) return;
        lastSignature = sig;
        latestMedia = track;
        notifyListeners("mediaChanged", track);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("supported", true);
        ret.put("hasPermission", true);
        ret.put("active", latestMedia != null ? latestMedia : JSObject.NULL);
        call.resolve(ret);
    }

    private static JSObject copyWithPlaying(JSObject src, boolean playing) {
        JSObject copy = new JSObject();
        copy.put("title", src.optString("title", ""));
        copy.put("artist", src.optString("artist", ""));
        copy.put("packageName", src.optString("packageName", ""));
        copy.put("playing", playing);
        copy.put("primary", src.opt("primary"));
        copy.put("secondary", src.opt("secondary"));
        copy.put("tertiary", src.opt("tertiary"));
        return copy;
    }

    private static String firstNonEmpty(String a, String b) {
        if (a != null && !a.trim().isEmpty()) return a;
        if (b != null && !b.trim().isEmpty()) return b;
        return "";
    }

    private static String sanitizeText(String raw) {
        if (raw == null) return "";
        String cleaned = raw.trim();
        if (cleaned.length() > MAX_FIELD_LEN) {
            cleaned = cleaned.substring(0, MAX_FIELD_LEN);
        }
        return cleaned;
    }

    private static int[] derivePalette(String seed) {
        float hue = Math.abs(seed.hashCode()) % 360;
        int c1 = Color.HSVToColor(new float[] { hue, 0.68f, 0.88f }) & 0x00FFFFFF;
        int c2 = Color.HSVToColor(new float[] { (hue + 36f) % 360f, 0.72f, 0.68f }) & 0x00FFFFFF;
        int c3 = Color.HSVToColor(new float[] { (hue + 315f) % 360f, 0.62f, 0.92f }) & 0x00FFFFFF;
        return new int[] { c1, c2, c3 };
    }
}
