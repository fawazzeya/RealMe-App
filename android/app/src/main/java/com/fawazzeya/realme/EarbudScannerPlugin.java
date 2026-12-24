package com.fawazzeya.realme;

import android.bluetooth.BluetoothA2dp;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothClass;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothHeadset;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.Manifest;
import android.os.Build;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;

@CapacitorPlugin(
    name = "EarbudScanner",
    permissions = {
        @Permission(
            alias = "bluetooth",
            strings = { Manifest.permission.BLUETOOTH_CONNECT }
        )
    }
)
public class EarbudScannerPlugin extends Plugin {

    // Android BluetoothDevice hidden metadata keys (API 29+)
    private static final int METADATA_UNTETHERED_LEFT_BATTERY = 10;
    private static final int METADATA_UNTETHERED_RIGHT_BATTERY = 11;
    private static final int METADATA_UNTETHERED_CASE_BATTERY = 12;

    private static final String ACTION_BATTERY_LEVEL_CHANGED = "android.bluetooth.device.action.BATTERY_LEVEL_CHANGED";
    private static final String EXTRA_BATTERY_LEVEL = "android.bluetooth.device.extra.BATTERY_LEVEL";

    private BroadcastReceiver btReceiver;
    private OpoProtocolClient opoClient;

    @Override
    public void load() {
        super.load();
        opoClient = new OpoProtocolClient(new OpoProtocolClient.Callback() {
            @Override
            public void onConnectionState(boolean connected, String mac, String error) {
                JSObject payload = new JSObject();
                payload.put("connected", connected);
                payload.put("mac", mac == null ? "" : mac);
                if (error != null && !error.isEmpty()) {
                    payload.put("error", error);
                }
                notifyListeners("protocolStatus", payload);
            }

            @Override
            public void onAncState(int mode, String rawHex) {
                JSObject payload = new JSObject();
                payload.put("mode", mode);
                payload.put("raw", rawHex == null ? "" : rawHex);
                notifyListeners("ancChanged", payload);
            }

            @Override
            public void onPacketLog(String dir, String hex) {
                JSObject payload = new JSObject();
                payload.put("dir", dir);
                payload.put("hex", hex);
                notifyListeners("protocolLog", payload);
            }
        });
        registerBluetoothReceiver();
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        if (opoClient != null) {
            opoClient.destroy();
            opoClient = null;
        }
        if (btReceiver != null) {
            try {
                getContext().unregisterReceiver(btReceiver);
            } catch (Exception ignored) {}
            btReceiver = null;
        }
    }

    private void registerBluetoothReceiver() {
        if (btReceiver != null) return;
        btReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || intent.getAction() == null) return;
                String action = intent.getAction();
                BluetoothDevice device = getDeviceExtra(intent);
                if (device == null) return;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                    getPermissionState("bluetooth") != PermissionState.GRANTED) {
                    return;
                }

                String name = safeName(device);
                if (name == null || name.trim().isEmpty()) return;

                JSObject payload = buildDeviceObject(device, name);
                if (ACTION_BATTERY_LEVEL_CHANGED.equals(action)) {
                    int extraLevel = intent.getIntExtra(EXTRA_BATTERY_LEVEL, -1);
                    if (extraLevel >= 0 && extraLevel <= 100 && payload.isNull("battery")) {
                        payload.put("battery", extraLevel);
                    }
                } else if (BluetoothDevice.ACTION_ACL_DISCONNECTED.equals(action)) {
                    payload.put("connected", false);
                } else if (BluetoothDevice.ACTION_ACL_CONNECTED.equals(action)) {
                    payload.put("connected", true);
                } else if (BluetoothA2dp.ACTION_CONNECTION_STATE_CHANGED.equals(action)
                        || BluetoothHeadset.ACTION_CONNECTION_STATE_CHANGED.equals(action)) {
                    int state = intent.getIntExtra(BluetoothProfile.EXTRA_STATE, BluetoothProfile.STATE_DISCONNECTED);
                    payload.put("connected", state == BluetoothProfile.STATE_CONNECTED);
                }
                notifyListeners("deviceChanged", payload);
            }
        };

        IntentFilter filter = new IntentFilter();
        filter.addAction(ACTION_BATTERY_LEVEL_CHANGED);
        filter.addAction(BluetoothDevice.ACTION_ACL_CONNECTED);
        filter.addAction(BluetoothDevice.ACTION_ACL_DISCONNECTED);
        filter.addAction(BluetoothA2dp.ACTION_CONNECTION_STATE_CHANGED);
        filter.addAction(BluetoothHeadset.ACTION_CONNECTION_STATE_CHANGED);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                getContext().registerReceiver(btReceiver, filter, Context.RECEIVER_EXPORTED);
            } else {
                getContext().registerReceiver(btReceiver, filter);
            }
        } catch (Exception ignored) {}
    }

    @SuppressWarnings("deprecation")
    private BluetoothDevice getDeviceExtra(Intent intent) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                return intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice.class);
            }
            return intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
        } catch (Exception ignored) {
            return null;
        }
    }

    @PluginMethod
    public void getPairedDevices(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (getPermissionState("bluetooth") != PermissionState.GRANTED) {
                requestPermissionForAlias("bluetooth", call, "bluetoothPermsCallback");
                return;
            }
        }
        resolvePairedDevices(call);
    }

    @PermissionCallback
    private void bluetoothPermsCallback(PluginCall call) {
        if (getPermissionState("bluetooth") == PermissionState.GRANTED) {
            resolvePairedDevices(call);
        } else {
            JSObject ret = new JSObject();
            ret.put("supported", true);
            ret.put("enabled", false);
            ret.put("permissionDenied", true);
            ret.put("devices", new JSArray());
            call.resolve(ret);
        }
    }

    private void resolvePairedDevices(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            BluetoothManager manager = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
            BluetoothAdapter adapter = manager != null ? manager.getAdapter() : BluetoothAdapter.getDefaultAdapter();

            if (adapter == null) {
                ret.put("supported", false);
                ret.put("enabled", false);
                ret.put("devices", new JSArray());
                call.resolve(ret);
                return;
            }

            ret.put("supported", true);
            ret.put("enabled", adapter.isEnabled());

            JSArray list = new JSArray();
            if (adapter.isEnabled()) {
                Set<BluetoothDevice> bonded = adapter.getBondedDevices();
                if (bonded != null) {
                    for (BluetoothDevice d : bonded) {
                        String name = safeName(d);
                        if (name == null || name.trim().isEmpty()) {
                            continue;
                        }
                        list.put(buildDeviceObject(d, name));
                    }
                }
            }

            ret.put("devices", list);
            call.resolve(ret);
        } catch (SecurityException se) {
            ret.put("supported", true);
            ret.put("enabled", false);
            ret.put("permissionDenied", true);
            ret.put("devices", new JSArray());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Bluetooth scan failed: " + e.getMessage());
        }
    }

    private JSObject buildDeviceObject(BluetoothDevice d, String name) {
        boolean isAudio = isAudioDevice(d, name);
        boolean connected = isDeviceConnected(d);
        int battery = getDeviceBattery(d);
        int batteryL = getMetadataBattery(d, METADATA_UNTETHERED_LEFT_BATTERY);
        int batteryR = getMetadataBattery(d, METADATA_UNTETHERED_RIGHT_BATTERY);
        int batteryC = getMetadataBattery(d, METADATA_UNTETHERED_CASE_BATTERY);

        JSObject obj = new JSObject();
        obj.put("name", name);
        obj.put("mac", safeAddress(d));
        obj.put("isAudio", isAudio);
        obj.put("connected", connected);
        obj.put("battery", (battery >= 0 && battery <= 100) ? battery : JSObject.NULL);
        obj.put("batteryL", (batteryL >= 0 && batteryL <= 100) ? batteryL : JSObject.NULL);
        obj.put("batteryR", (batteryR >= 0 && batteryR <= 100) ? batteryR : JSObject.NULL);
        obj.put("batteryC", (batteryC >= 0 && batteryC <= 100) ? batteryC : JSObject.NULL);
        return obj;
    }

    @PluginMethod
    public void openBluetoothSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_BLUETOOTH_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open Bluetooth settings: " + e.getMessage());
        }
    }

    @PluginMethod
    public void connectControl(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            getPermissionState("bluetooth") != PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("reason", "Grant Bluetooth permission via Detect first");
            call.resolve(ret);
            return;
        }
        if (opoClient == null) {
            call.reject("Protocol client not initialized");
            return;
        }
        String mac = call.getString("mac", "");
        BluetoothDevice target = findBondedDevice(mac);
        if (target == null) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("reason", "No paired audio device found");
            call.resolve(ret);
            return;
        }
        opoClient.connect(target);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        ret.put("mac", safeAddress(target));
        call.resolve(ret);
    }

    @PluginMethod
    public void disconnectControl(PluginCall call) {
        if (opoClient != null) {
            opoClient.disconnect();
        }
        boolean audioRequested = false;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
            getPermissionState("bluetooth") == PermissionState.GRANTED) {
            String mac = call.getString("mac", "");
            BluetoothDevice target = findBondedDevice(mac);
            if (target != null) {
                disconnectBluetoothProfiles(target);
                audioRequested = true;
            }
        }
        JSObject ret = new JSObject();
        ret.put("ok", true);
        ret.put("audioRequested", audioRequested);
        call.resolve(ret);
    }

    @PluginMethod
    public void connectAudio(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            getPermissionState("bluetooth") != PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("reason", "Grant Bluetooth permission via Detect first");
            call.resolve(ret);
            return;
        }
        String mac = call.getString("mac", "");
        BluetoothDevice target = findBondedDeviceAllowDisconnected(mac);
        if (target == null) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("reason", "No paired earbuds found");
            call.resolve(ret);
            return;
        }
        connectBluetoothProfiles(target);
        if (opoClient != null) {
            opoClient.connect(target);
        }
        JSObject ret = new JSObject();
        ret.put("ok", true);
        ret.put("mac", safeAddress(target));
        ret.put("name", safeName(target) != null ? safeName(target) : "");
        call.resolve(ret);
    }

    private void connectBluetoothProfiles(final BluetoothDevice device) {
        if (device == null) return;
        try {
            BluetoothManager manager = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
            final BluetoothAdapter adapter = manager != null ? manager.getAdapter() : BluetoothAdapter.getDefaultAdapter();
            if (adapter == null) return;

            int[] profiles = new int[] { BluetoothProfile.A2DP, BluetoothProfile.HEADSET };
            for (final int profileType : profiles) {
                adapter.getProfileProxy(getContext(), new BluetoothProfile.ServiceListener() {
                    @Override
                    public void onServiceConnected(int profile, BluetoothProfile proxy) {
                        try {
                            Method connect = proxy.getClass().getMethod("connect", BluetoothDevice.class);
                            connect.invoke(proxy, device);
                        } catch (Exception ignored) {
                            // Some OEMs/Android versions restrict non-system profile connect
                        } finally {
                            try {
                                adapter.closeProfileProxy(profile, proxy);
                            } catch (Exception ignored) {}
                        }
                    }

                    @Override
                    public void onServiceDisconnected(int profile) {}
                }, profileType);
            }
        } catch (Exception ignored) {}
    }

    private BluetoothDevice findBondedDeviceAllowDisconnected(String mac) {
        try {
            BluetoothManager manager = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
            BluetoothAdapter adapter = manager != null ? manager.getAdapter() : BluetoothAdapter.getDefaultAdapter();
            if (adapter == null || !adapter.isEnabled()) return null;
            Set<BluetoothDevice> bonded = adapter.getBondedDevices();
            if (bonded == null) return null;

            if (mac != null && !mac.isEmpty()) {
                for (BluetoothDevice d : bonded) {
                    if (mac.equalsIgnoreCase(safeAddress(d))) return d;
                }
            }
            for (BluetoothDevice d : bonded) {
                String name = safeName(d);
                if (name != null && isDeviceConnected(d) && isAudioDevice(d, name)) {
                    return d;
                }
            }
            for (BluetoothDevice d : bonded) {
                String name = safeName(d);
                if (name != null && isAudioDevice(d, name)) {
                    return d;
                }
            }
        } catch (SecurityException ignored) {}
        return null;
    }

    private void disconnectBluetoothProfiles(final BluetoothDevice device) {
        if (device == null) return;
        try {
            BluetoothManager manager = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
            final BluetoothAdapter adapter = manager != null ? manager.getAdapter() : BluetoothAdapter.getDefaultAdapter();
            if (adapter == null) return;

            int[] profiles = new int[] { BluetoothProfile.A2DP, BluetoothProfile.HEADSET };
            for (final int profileType : profiles) {
                adapter.getProfileProxy(getContext(), new BluetoothProfile.ServiceListener() {
                    @Override
                    public void onServiceConnected(int profile, BluetoothProfile proxy) {
                        try {
                            Method disconnect = proxy.getClass().getMethod("disconnect", BluetoothDevice.class);
                            disconnect.invoke(proxy, device);
                        } catch (Exception ignored) {
                            // Some OEMs/Android versions restrict non-system profile disconnect
                        } finally {
                            try {
                                adapter.closeProfileProxy(profile, proxy);
                            } catch (Exception ignored) {}
                        }
                    }

                    @Override
                    public void onServiceDisconnected(int profile) {}
                }, profileType);
            }
        } catch (Exception ignored) {}
    }

    @PluginMethod
    public void queryAnc(PluginCall call) {
        boolean sent = opoClient != null && opoClient.isConnected();
        if (sent) {
            opoClient.queryAnc();
        }
        JSObject ret = new JSObject();
        ret.put("ok", sent);
        call.resolve(ret);
    }

    @PluginMethod
    public void setAncMode(PluginCall call) {
        Integer mode = call.getInt("mode");
        if (mode == null || mode < 0 || mode > 3) {
            call.reject("Invalid ANC mode");
            return;
        }
        if (opoClient == null) {
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("reason", "Protocol client unavailable");
            call.resolve(ret);
            return;
        }
        if (!opoClient.isConnected()) {
            String mac = call.getString("mac", "");
            BluetoothDevice target = findBondedDevice(mac);
            if (target != null) {
                opoClient.connect(target);
            }
            JSObject ret = new JSObject();
            ret.put("ok", false);
            ret.put("connecting", target != null);
            ret.put("reason", target != null
                ? "Connecting Bluetooth control channel..."
                : "Earbuds control channel not connected");
            call.resolve(ret);
            return;
        }
        boolean ok = opoClient.setAncMode(mode);
        JSObject ret = new JSObject();
        ret.put("ok", ok);
        call.resolve(ret);
    }

    private BluetoothDevice findBondedDevice(String mac) {
        try {
            BluetoothManager manager = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE);
            BluetoothAdapter adapter = manager != null ? manager.getAdapter() : BluetoothAdapter.getDefaultAdapter();
            if (adapter == null || !adapter.isEnabled()) return null;
            Set<BluetoothDevice> bonded = adapter.getBondedDevices();
            if (bonded == null) return null;

            if (mac != null && !mac.isEmpty()) {
                for (BluetoothDevice d : bonded) {
                    if (mac.equalsIgnoreCase(safeAddress(d))) return d;
                }
            }
            for (BluetoothDevice d : bonded) {
                String name = safeName(d);
                if (name != null && isDeviceConnected(d) && isAudioDevice(d, name)) {
                    return d;
                }
            }
            for (BluetoothDevice d : bonded) {
                if (isDeviceConnected(d)) return d;
            }
        } catch (SecurityException ignored) {}
        return null;
    }

    private String safeName(BluetoothDevice d) {
        try {
            return d.getName();
        } catch (SecurityException e) {
            return null;
        }
    }

    private String safeAddress(BluetoothDevice d) {
        try {
            return d.getAddress();
        } catch (SecurityException e) {
            return "";
        }
    }

    private boolean isAudioDevice(BluetoothDevice d, String name) {
        try {
            BluetoothClass bc = d.getBluetoothClass();
            if (bc != null && bc.getMajorDeviceClass() == BluetoothClass.Device.Major.AUDIO_VIDEO) {
                return true;
            }
        } catch (Exception ignored) {}
        String lower = name.toLowerCase(Locale.ROOT);
        return lower.contains("bud")
            || lower.contains("enco")
            || lower.contains("pod")
            || lower.contains("air")
            || lower.contains("soundcore")
            || lower.contains("liberty")
            || lower.contains("realme")
            || lower.contains("oneplus")
            || lower.contains("oppo")
            || lower.contains("dizo")
            || lower.contains("head")
            || lower.contains("ear")
            || lower.contains("neck");
    }

    private boolean isDeviceConnected(BluetoothDevice d) {
        try {
            Method m = d.getClass().getMethod("isConnected");
            Object res = m.invoke(d);
            if (res instanceof Boolean && (Boolean) res) {
                return true;
            }
        } catch (Exception ignored) {}

        // Public API fallback: check active Bluetooth audio outputs via AudioManager
        try {
            AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            if (am != null) {
                String targetMac = safeAddress(d);
                String targetName = safeName(d);
                AudioDeviceInfo[] outputs = am.getDevices(AudioManager.GET_DEVICES_OUTPUTS);
                for (AudioDeviceInfo info : outputs) {
                    int type = info.getType();
                    boolean isBt = type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP
                        || type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO
                        || (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                            && (type == AudioDeviceInfo.TYPE_BLE_HEADSET
                                || type == AudioDeviceInfo.TYPE_BLE_SPEAKER));
                    if (!isBt) continue;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                        String addr = info.getAddress();
                        if (addr != null && !addr.isEmpty() && targetMac != null && addr.equalsIgnoreCase(targetMac)) {
                            return true;
                        }
                    }
                    CharSequence product = info.getProductName();
                    if (product != null && targetName != null && product.toString().equalsIgnoreCase(targetName)) {
                        return true;
                    }
                }
            }
        } catch (Exception ignored) {}
        return false;
    }

    private int getDeviceBattery(BluetoothDevice d) {
        try {
            Method m = d.getClass().getMethod("getBatteryLevel");
            Object res = m.invoke(d);
            if (res instanceof Integer) {
                return (Integer) res;
            }
        } catch (Exception ignored) {}
        return -1;
    }

    private int getMetadataBattery(BluetoothDevice d, int key) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return -1;
        try {
            Method m = d.getClass().getMethod("getMetadata", int.class);
            Object res = m.invoke(d, key);
            if (res instanceof byte[]) {
                String str = new String((byte[]) res, StandardCharsets.UTF_8).trim();
                if (!str.isEmpty()) {
                    int val = Integer.parseInt(str);
                    if (val >= 0 && val <= 100) return val;
                }
            }
        } catch (Exception ignored) {}
        return -1;
    }
}
