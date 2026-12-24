package com.fawazzeya.realme;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Open-source OPO v1 (OPPO / OnePlus / realme) Bluetooth Classic RFCOMM client.
 *
 * Uses documented public community wire framing over vendor UUID
 * 0000079a-d102-11e1-9b23-00025b00a5a5 for ANC / Transparency interoperability.
 * Runs strictly on background threads and requires only BLUETOOTH_CONNECT.
 */
public class OpoProtocolClient {

    public interface Callback {
        void onConnectionState(boolean connected, String mac, String error);
        void onAncState(int mode, String rawHex);
        void onPacketLog(String dir, String hex);
    }

    public static final UUID OPO_RFCOMM_UUID = UUID.fromString("0000079a-d102-11e1-9b23-00025b00a5a5");

    // Documented OPO v1 initialization HELLO frame
    private static final byte[] HELLO_FRAME = new byte[] {
        (byte) 0xAA, 0x07, 0x00, 0x00, 0x00, 0x01, 0x23, 0x00, 0x00, 0x12
    };

    // Documented OPO v1 command codes (little-endian on wire)
    private static final int CMD_QUERY_ANC = 0x010C;
    private static final int CMD_RESP_ANC = 0x810C;
    private static final int CMD_NOTIFY_ANC = 0x020C;
    private static final int CMD_SET_ANC = 0x0404;
    private static final int CMD_RESP_SET_ANC = 0x8404;

    private static final int MAX_FRAME_LEN = 248;

    private final Callback callback;
    private final ExecutorService executor = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "OpoRfcomm");
        t.setDaemon(true);
        return t;
    });
    private final Object writeLock = new Object();
    private final AtomicBoolean running = new AtomicBoolean(false);
    private final AtomicInteger seqCounter = new AtomicInteger(1);

    private volatile BluetoothSocket socket;
    private volatile OutputStream outStream;
    private volatile InputStream inStream;
    private volatile String activeMac = "";
    private volatile Thread readerThread;

    public OpoProtocolClient(Callback callback) {
        this.callback = callback;
    }

    public boolean isConnected() {
        BluetoothSocket s = socket;
        return running.get() && s != null && s.isConnected();
    }

    public String getActiveMac() {
        return activeMac;
    }

    public void connect(BluetoothDevice device) {
        if (device == null) {
            callback.onConnectionState(false, "", "No Bluetooth device provided");
            return;
        }
        final String mac;
        try {
            mac = device.getAddress();
        } catch (SecurityException se) {
            callback.onConnectionState(false, "", "Bluetooth permission required");
            return;
        }
        if (mac == null || !BluetoothAdapter.checkBluetoothAddress(mac)) {
            callback.onConnectionState(false, "", "Invalid Bluetooth address");
            return;
        }
        if (isConnected() && mac.equalsIgnoreCase(activeMac)) {
            callback.onConnectionState(true, activeMac, null);
            return;
        }

        executor.execute(() -> {
            closeSocketQuietly();
            BluetoothSocket s = null;
            try {
                try {
                    s = device.createRfcommSocketToServiceRecord(OPO_RFCOMM_UUID);
                    s.connect();
                } catch (IOException primaryErr) {
                    closeQuietly(s);
                    s = device.createInsecureRfcommSocketToServiceRecord(OPO_RFCOMM_UUID);
                    s.connect();
                }

                socket = s;
                outStream = s.getOutputStream();
                inStream = s.getInputStream();
                activeMac = mac;
                running.set(true);

                startReaderLoop(mac);
                callback.onConnectionState(true, mac, null);

                // Handshake & initial ANC/Transparency state query
                writeRaw(HELLO_FRAME);
                try {
                    Thread.sleep(250);
                } catch (InterruptedException ignored) {}
                queryAncInternal();
            } catch (SecurityException se) {
                closeSocketQuietly();
                callback.onConnectionState(false, mac, "Bluetooth permission denied");
            } catch (IOException ioe) {
                closeSocketQuietly();
                callback.onConnectionState(false, mac, "Control channel unavailable: " + ioe.getMessage());
            } catch (Exception ex) {
                closeSocketQuietly();
                callback.onConnectionState(false, mac, "Connection error: " + ex.getMessage());
            }
        });
    }

    public void disconnect() {
        executor.execute(() -> {
            String prevMac = activeMac;
            closeSocketQuietly();
            callback.onConnectionState(false, prevMac, null);
        });
    }

    public void destroy() {
        closeSocketQuietly();
        executor.shutdownNow();
    }

    public void queryAnc() {
        executor.execute(this::queryAncInternal);
    }

    private void queryAncInternal() {
        if (!isConnected()) return;
        byte[] frame = buildFrame(CMD_QUERY_ANC, new byte[] { 0x01, 0x01 });
        writeRaw(frame);
    }

    public boolean setAncMode(int uiMode) {
        if (!isConnected()) {
            return false;
        }
        // Verified realme Buds OPO v1 mapping:
        // Off = 0x01, Transparency = 0x02, ANC (Noise Cancellation) = 0x04, Adaptive = 0x08
        final byte modeByte;
        switch (uiMode) {
            case 0:
                modeByte = 0x01; // Off
                break;
            case 1:
                modeByte = 0x04; // Noise Cancellation (ANC)
                break;
            case 2:
                modeByte = 0x08; // Adaptive
                break;
            case 3:
                modeByte = 0x02; // Transparency
                break;
            default:
                modeByte = 0x01;
                break;
        }
        final byte[] frame = buildFrame(CMD_SET_ANC, new byte[] { 0x01, 0x01, modeByte });
        executor.execute(() -> writeRaw(frame));
        return true;
    }

    private byte[] buildFrame(int cmd, byte[] payload) {
        int payLen = payload == null ? 0 : payload.length;
        int totalLen = 7 + payLen;
        byte[] frame = new byte[2 + totalLen];
        frame[0] = (byte) 0xAA;
        frame[1] = (byte) (totalLen & 0xFF);
        frame[2] = 0x00;
        frame[3] = 0x00;
        frame[4] = (byte) (cmd & 0xFF);
        frame[5] = (byte) ((cmd >> 8) & 0xFF);
        frame[6] = (byte) (seqCounter.getAndIncrement() & 0xFF);
        frame[7] = (byte) (payLen & 0xFF);
        frame[8] = (byte) ((payLen >> 8) & 0xFF);
        if (payLen > 0) {
            System.arraycopy(payload, 0, frame, 9, payLen);
        }
        return frame;
    }

    private void writeRaw(byte[] bytes) {
        synchronized (writeLock) {
            OutputStream out = outStream;
            if (out == null || !running.get()) return;
            try {
                out.write(bytes);
                out.flush();
                callback.onPacketLog("TX", toHex(bytes));
            } catch (IOException e) {
                String prevMac = activeMac;
                closeSocketQuietly();
                callback.onConnectionState(false, prevMac, "Write failed: " + e.getMessage());
            }
        }
    }

    private void startReaderLoop(String mac) {
        Thread prev = readerThread;
        if (prev != null) prev.interrupt();

        Thread t = new Thread(() -> {
            InputStream in = inStream;
            if (in == null) return;
            try {
                while (running.get() && !Thread.currentThread().isInterrupted()) {
                    int magic = in.read();
                    if (magic < 0) break;
                    if ((magic & 0xFF) != 0xAA) continue;

                    int totalLen = in.read();
                    if (totalLen < 0) break;
                    if (totalLen < 7 || totalLen > MAX_FRAME_LEN) continue;

                    byte[] body = new byte[totalLen];
                    if (!readFully(in, body, totalLen)) break;

                    byte[] full = new byte[2 + totalLen];
                    full[0] = (byte) 0xAA;
                    full[1] = (byte) (totalLen & 0xFF);
                    System.arraycopy(body, 0, full, 2, totalLen);
                    String hex = toHex(full);
                    callback.onPacketLog("RX", hex);

                    int cmd = (body[2] & 0xFF) | ((body[3] & 0xFF) << 8);
                    int payLen = (body[5] & 0xFF) | ((body[6] & 0xFF) << 8);
                    if (payLen < 0 || 7 + payLen > totalLen) continue;

                    if (cmd == CMD_RESP_ANC || cmd == CMD_NOTIFY_ANC || cmd == CMD_RESP_SET_ANC || cmd == CMD_SET_ANC) {
                        int mode = parseAncMode(body, 7, payLen);
                        if (mode >= 0) {
                            callback.onAncState(mode, hex);
                        }
                    }
                }
            } catch (IOException ignored) {
                // Socket closed or disconnected
            } finally {
                if (mac.equalsIgnoreCase(activeMac)) {
                    closeSocketQuietly();
                    callback.onConnectionState(false, mac, null);
                }
            }
        }, "OpoRfcommReader");
        t.setDaemon(true);
        readerThread = t;
        t.start();
    }

    private static int parseAncMode(byte[] body, int offset, int payLen) {
        if (payLen <= 0) return -1;
        // Standard responses carry mode in the trailing byte (e.g., 01 01 <mode>)
        // while compact push notifications may carry it in byte 0 or 1.
        int candidate = -1;
        if (payLen >= 3) {
            candidate = body[offset + 2] & 0xFF;
            int mapped = mapWireToUiMode(candidate);
            if (mapped >= 0) return mapped;
            candidate = body[offset + payLen - 1] & 0xFF;
            mapped = mapWireToUiMode(candidate);
            if (mapped >= 0) return mapped;
        }
        candidate = body[offset] & 0xFF;
        return mapWireToUiMode(candidate);
    }

    private static int mapWireToUiMode(int wireByte) {
        switch (wireByte) {
            case 0x01:
                return 0; // Off
            case 0x02:
                return 3; // Transparency
            case 0x04:
                return 1; // Noise Cancellation (ANC)
            case 0x08:
                return 2; // Adaptive
            default:
                return -1;
        }
    }

    private static boolean readFully(InputStream in, byte[] dst, int len) throws IOException {
        int off = 0;
        while (off < len) {
            int n = in.read(dst, off, len - off);
            if (n < 0) return false;
            off += n;
        }
        return true;
    }

    private void closeSocketQuietly() {
        running.set(false);
        Thread t = readerThread;
        readerThread = null;
        if (t != null) t.interrupt();
        closeQuietly(socket);
        socket = null;
        outStream = null;
        inStream = null;
        activeMac = "";
    }

    private static void closeQuietly(BluetoothSocket s) {
        if (s != null) {
            try {
                s.close();
            } catch (Exception ignored) {}
        }
    }

    private static String toHex(byte[] data) {
        StringBuilder sb = new StringBuilder(data.length * 3);
        for (int i = 0; i < data.length; i++) {
            if (i > 0) sb.append(' ');
            int v = data[i] & 0xFF;
            if (v < 16) sb.append('0');
            sb.append(Integer.toHexString(v).toUpperCase());
        }
        return sb.toString();
    }
}
