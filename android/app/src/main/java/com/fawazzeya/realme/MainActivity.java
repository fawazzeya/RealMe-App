package com.fawazzeya.realme;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(EarbudScannerPlugin.class);
        registerPlugin(MediaColorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
