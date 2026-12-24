package com.fawazzeya.realme;

import android.content.ComponentName;
import android.content.Intent;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MediaColor")
public class MediaColorPlugin extends Plugin {

    @Override
    public void load() {
        super.load();
        MediaColorListenerService.setListener(media -> {
            if (media != null) {
                notifyListeners("mediaChanged", media);
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        MediaColorListenerService.setListener(null);
        super.handleOnDestroy();
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        boolean granted = isNotificationAccessGranted();
        if (granted) {
            MediaColorListenerService.refreshNow(getContext());
        }
        JSObject ret = new JSObject();
        ret.put("supported", true);
        ret.put("hasPermission", granted);
        JSObject latest = MediaColorListenerService.getLatestMedia();
        ret.put("active", (granted && latest != null && !latest.optString("title", "").isEmpty()) ? latest : JSObject.NULL);
        call.resolve(ret);
    }

    @PluginMethod
    public void openNotificationAccessSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open Notification Access settings: " + e.getMessage());
        }
    }

    private boolean isNotificationAccessGranted() {
        try {
            String flat = Settings.Secure.getString(
                getContext().getContentResolver(),
                "enabled_notification_listeners"
            );
            if (flat == null || flat.isEmpty()) return false;
            ComponentName cn = new ComponentName(getContext(), MediaColorListenerService.class);
            String targetFull = cn.flattenToString();
            String targetShort = cn.flattenToShortString();
            return flat.contains(targetFull) || flat.contains(targetShort);
        } catch (Exception ignored) {
            return false;
        }
    }
}
