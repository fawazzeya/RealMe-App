package com.fawazzeya.realme;

import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.os.Handler;
import android.os.Looper;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import com.getcapacitor.JSObject;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class MediaColorListenerService extends NotificationListenerService {

    public interface Listener {
        void onMediaUpdate(JSObject media);
    }

    private static volatile JSObject latestMedia = null;
    private static volatile Listener pluginListener = null;

    private MediaSessionManager sessionManager;
    private final List<MediaController> activeControllers = new ArrayList<>();
    private final Map<MediaController, MediaController.Callback> controllerCallbacks = new HashMap<>();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private String lastSignature = "";

    private final MediaSessionManager.OnActiveSessionsChangedListener sessionsChangedListener =
        controllers -> mainHandler.post(() -> attachControllers(controllers));

    public static JSObject getLatestMedia() {
        return latestMedia;
    }

    public static void setListener(Listener listener) {
        pluginListener = listener;
        if (listener != null && latestMedia != null) {
            listener.onMediaUpdate(latestMedia);
        }
    }

    public static void refreshNow(Context context) {
        try {
            MediaSessionManager mgr = (MediaSessionManager) context.getSystemService(Context.MEDIA_SESSION_SERVICE);
            if (mgr == null) return;
            ComponentName cn = new ComponentName(context, MediaColorListenerService.class);
            List<MediaController> controllers = mgr.getActiveSessions(cn);
            JSObject obj = pickBestTrack(controllers);
            if (obj != null) {
                latestMedia = obj;
                Listener l = pluginListener;
                if (l != null) l.onMediaUpdate(obj);
            }
        } catch (SecurityException ignored) {
            // Notification access not yet granted
        } catch (Exception ignored) {}
    }

    @Override
    public void onListenerConnected() {
        super.onListenerConnected();
        startObserving();
    }

    @Override
    public void onListenerDisconnected() {
        super.onListenerDisconnected();
        stopObserving();
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        refreshFromManager();
    }

    @Override
    public void onNotificationRemoved(StatusBarNotification sbn) {
        refreshFromManager();
    }

    @Override
    public void onDestroy() {
        stopObserving();
        super.onDestroy();
    }

    private void startObserving() {
        try {
            sessionManager = (MediaSessionManager) getSystemService(Context.MEDIA_SESSION_SERVICE);
            if (sessionManager == null) return;
            ComponentName cn = new ComponentName(this, MediaColorListenerService.class);
            sessionManager.addOnActiveSessionsChangedListener(sessionsChangedListener, cn, mainHandler);
            attachControllers(sessionManager.getActiveSessions(cn));
        } catch (SecurityException ignored) {
        } catch (Exception ignored) {}
    }

    private void stopObserving() {
        try {
            if (sessionManager != null) {
                sessionManager.removeOnActiveSessionsChangedListener(sessionsChangedListener);
            }
        } catch (Exception ignored) {}
        detachControllers();
    }

    private void refreshFromManager() {
        try {
            if (sessionManager == null) {
                sessionManager = (MediaSessionManager) getSystemService(Context.MEDIA_SESSION_SERVICE);
            }
            if (sessionManager == null) return;
            ComponentName cn = new ComponentName(this, MediaColorListenerService.class);
            final List<MediaController> controllers = sessionManager.getActiveSessions(cn);
            mainHandler.post(() -> attachControllers(controllers));
        } catch (Exception ignored) {}
    }

    private void detachControllers() {
        for (MediaController c : activeControllers) {
            MediaController.Callback cb = controllerCallbacks.get(c);
            if (cb != null) {
                try {
                    c.unregisterCallback(cb);
                } catch (Exception ignored) {}
            }
        }
        activeControllers.clear();
        controllerCallbacks.clear();
    }

    private void attachControllers(List<MediaController> controllers) {
        detachControllers();
        if (controllers != null) {
            for (MediaController c : controllers) {
                MediaController.Callback cb = new MediaController.Callback() {
                    @Override
                    public void onMetadataChanged(MediaMetadata metadata) {
                        publishBest(activeControllers);
                    }

                    @Override
                    public void onPlaybackStateChanged(PlaybackState state) {
                        publishBest(activeControllers);
                    }
                };
                try {
                    c.registerCallback(cb, mainHandler);
                    activeControllers.add(c);
                    controllerCallbacks.put(c, cb);
                } catch (Exception ignored) {}
            }
        }
        publishBest(activeControllers);
    }

    private void publishBest(List<MediaController> controllers) {
        JSObject obj = pickBestTrack(controllers);
        String sig = obj == null ? "none" : (
            obj.optString("title", "") + "|" +
            obj.optString("artist", "") + "|" +
            obj.optBoolean("playing", false) + "|" +
            obj.optInt("primary", 0)
        );
        if (sig.equals(lastSignature)) return;
        lastSignature = sig;
        latestMedia = obj;
        Listener l = pluginListener;
        if (l != null) {
            l.onMediaUpdate(obj != null ? obj : emptyTrack());
        }
    }

    private static JSObject emptyTrack() {
        JSObject empty = new JSObject();
        empty.put("title", "");
        empty.put("artist", "");
        empty.put("packageName", "");
        empty.put("playing", false);
        empty.put("primary", JSObject.NULL);
        empty.put("secondary", JSObject.NULL);
        empty.put("tertiary", JSObject.NULL);
        return empty;
    }

    private static JSObject pickBestTrack(List<MediaController> controllers) {
        if (controllers == null || controllers.isEmpty()) return null;
        MediaController best = null;
        for (MediaController c : controllers) {
            PlaybackState ps = c.getPlaybackState();
            MediaMetadata md = c.getMetadata();
            if (md == null) continue;
            String title = md.getString(MediaMetadata.METADATA_KEY_TITLE);
            if (title == null || title.trim().isEmpty()) continue;
            if (ps != null && ps.getState() == PlaybackState.STATE_PLAYING) {
                best = c;
                break;
            }
            if (best == null) {
                best = c;
            }
        }
        if (best == null) return null;

        MediaMetadata md = best.getMetadata();
        if (md == null) return null;
        String title = nonNull(md.getString(MediaMetadata.METADATA_KEY_TITLE));
        String artist = nonNull(md.getString(MediaMetadata.METADATA_KEY_ARTIST));
        if (artist.isEmpty()) {
            artist = nonNull(md.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST));
        }
        PlaybackState ps = best.getPlaybackState();
        boolean playing = ps != null && ps.getState() == PlaybackState.STATE_PLAYING;

        Bitmap art = md.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART);
        if (art == null) art = md.getBitmap(MediaMetadata.METADATA_KEY_ART);
        if (art == null) art = md.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON);

        int[] palette = extractPalette(art, title + artist);

        JSObject out = new JSObject();
        out.put("title", title);
        out.put("artist", artist);
        out.put("packageName", nonNull(best.getPackageName()));
        out.put("playing", playing);
        out.put("primary", palette[0]);
        out.put("secondary", palette[1]);
        out.put("tertiary", palette[2]);
        return out;
    }

    private static String nonNull(String s) {
        return s == null ? "" : s.trim();
    }

    private static int[] extractPalette(Bitmap art, String fallbackKey) {
        if (art != null && !art.isRecycled()) {
            try {
                Bitmap small = Bitmap.createScaledBitmap(art, 28, 28, true);
                int w = small.getWidth();
                int h = small.getHeight();
                // 12 hue buckets (30 degrees each) weighted by saturation & brightness
                float[] bucketWeight = new float[12];
                float[] bucketR = new float[12];
                float[] bucketG = new float[12];
                float[] bucketB = new float[12];
                float[] hsv = new float[3];

                float sumR = 0, sumG = 0, sumB = 0, count = 0;

                for (int y = 0; y < h; y++) {
                    for (int x = 0; x < w; x++) {
                        int px = small.getPixel(x, y);
                        int r = Color.red(px);
                        int g = Color.green(px);
                        int b = Color.blue(px);
                        Color.RGBToHSV(r, g, b, hsv);
                        float sat = hsv[1];
                        float val = hsv[2];
                        sumR += r;
                        sumG += g;
                        sumB += b;
                        count++;
                        if (sat < 0.14f || val < 0.14f || val > 0.96f) continue;
                        int idx = Math.min(11, Math.max(0, (int) (hsv[0] / 30f)));
                        float weight = sat * (0.4f + val * 0.6f);
                        bucketWeight[idx] += weight;
                        bucketR[idx] += r * weight;
                        bucketG[idx] += g * weight;
                        bucketB[idx] += b * weight;
                    }
                }

                if (small != art) {
                    small.recycle();
                }

                int b1 = -1, b2 = -1, b3 = -1;
                for (int i = 0; i < 12; i++) {
                    if (bucketWeight[i] <= 0.1f) continue;
                    if (b1 < 0 || bucketWeight[i] > bucketWeight[b1]) {
                        b3 = b2;
                        b2 = b1;
                        b1 = i;
                    } else if ((b2 < 0 || bucketWeight[i] > bucketWeight[b2]) && Math.abs(i - b1) >= 2) {
                        b3 = b2;
                        b2 = i;
                    } else if ((b3 < 0 || bucketWeight[i] > bucketWeight[b3]) && Math.abs(i - b1) >= 2) {
                        b3 = i;
                    }
                }

                if (b1 >= 0) {
                    int c1 = packColor(bucketR[b1] / bucketWeight[b1], bucketG[b1] / bucketWeight[b1], bucketB[b1] / bucketWeight[b1]);
                    int c2 = b2 >= 0
                        ? packColor(bucketR[b2] / bucketWeight[b2], bucketG[b2] / bucketWeight[b2], bucketB[b2] / bucketWeight[b2])
                        : shiftHue(c1, 35f, 0.78f);
                    int c3 = b3 >= 0
                        ? packColor(bucketR[b3] / bucketWeight[b3], bucketG[b3] / bucketWeight[b3], bucketB[b3] / bucketWeight[b3])
                        : shiftHue(c1, -40f, 1.08f);
                    return new int[] { c1, c2, c3 };
                }

                if (count > 0) {
                    int avg = packColor(sumR / count, sumG / count, sumB / count);
                    return new int[] { avg, shiftHue(avg, 30f, 0.8f), shiftHue(avg, -30f, 1.1f) };
                }
            } catch (Exception ignored) {}
        }

        // Deterministic pleasant fallback derived from song title/artist when no artwork is provided
        float hue = Math.abs(fallbackKey.hashCode()) % 360;
        int c1 = Color.HSVToColor(new float[] { hue, 0.68f, 0.88f }) & 0x00FFFFFF;
        int c2 = Color.HSVToColor(new float[] { (hue + 36f) % 360f, 0.72f, 0.68f }) & 0x00FFFFFF;
        int c3 = Color.HSVToColor(new float[] { (hue + 315f) % 360f, 0.62f, 0.92f }) & 0x00FFFFFF;
        return new int[] { c1, c2, c3 };
    }

    private static int packColor(float r, float g, float b) {
        int ri = Math.min(255, Math.max(0, Math.round(r)));
        int gi = Math.min(255, Math.max(0, Math.round(g)));
        int bi = Math.min(255, Math.max(0, Math.round(b)));
        return (ri << 16) | (gi << 8) | bi;
    }

    private static int shiftHue(int rgb, float deltaDeg, float valScale) {
        float[] hsv = new float[3];
        Color.colorToHSV(0xFF000000 | rgb, hsv);
        hsv[0] = (hsv[0] + deltaDeg + 360f) % 360f;
        hsv[2] = Math.min(0.95f, Math.max(0.28f, hsv[2] * valScale));
        return Color.HSVToColor(hsv) & 0x00FFFFFF;
    }
}
