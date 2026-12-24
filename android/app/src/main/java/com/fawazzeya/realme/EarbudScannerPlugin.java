package com.fawazzeya.realme;

import android.Manifest;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothClass;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.content.Context;
import android.content.Intent;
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
                        boolean isAudio = isAudioDevice(d, name);
                        boolean connected = isDeviceConnected(d);
                        int battery = getDeviceBattery(d);

                        JSObject obj = new JSObject();
                        obj.put("name", name);
                        obj.put("mac", d.getAddress());
                        obj.put("isAudio", isAudio);
                        obj.put("connected", connected);
                        if (battery >= 0 && battery <= 100) {
                            obj.put("battery", battery);
                        } else {
                            obj.put("battery", JSObject.NULL);
                        }
                        list.put(obj);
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

    private String safeName(BluetoothDevice d) {
        try {
            return d.getName();
        } catch (SecurityException e) {
            return null;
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
            return res instanceof Boolean && (Boolean) res;
        } catch (Exception ignored) {
            return false;
        }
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
}
