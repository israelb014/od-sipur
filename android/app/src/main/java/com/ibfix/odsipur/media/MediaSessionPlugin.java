package com.ibfix.odsipur.media;

import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Bridges the web player to a native MediaSession + foreground service so that
 * narration keeps playing with the screen off and shows lock-screen / notification controls.
 *
 * JS API (registerPlugin('MediaSession')):
 *   setMetadata({ title, artist, album, artwork: [{ src: dataUrl }] })
 *   setPlaybackState({ playbackState: 'playing' | 'paused' | 'none' })
 *   setPositionState({ duration, position, playbackRate })
 *   addListener('action', ({ action, seekTime }) => ...)
 */
@CapacitorPlugin(name = "MediaSession")
public class MediaSessionPlugin extends Plugin {

    static MediaSessionPlugin instance;

    // Current state, read by PlaybackService whenever it refreshes.
    static String title = "עוד סיפור";
    static String artist = "";
    static String album = "";
    static Bitmap artwork = null;
    static String playbackState = "none";
    static double duration = 0;
    static double position = 0;
    static double playbackRate = 1;
    static long positionUpdatedAt = 0;

    @Override
    public void load() {
        instance = this;
    }

    @Override
    protected void handleOnDestroy() {
        stopService();
        if (instance == this) instance = null;
    }

    /** Called by the service when a media button, notification action or lock-screen control is used. */
    static void emitAction(String action, Double seekTime) {
        MediaSessionPlugin p = instance;
        if (p == null) return;
        JSObject data = new JSObject();
        data.put("action", action);
        if (seekTime != null) data.put("seekTime", seekTime);
        p.notifyListeners("action", data);
    }

    @PluginMethod
    public void setMetadata(PluginCall call) {
        title = call.getString("title", title);
        artist = call.getString("artist", artist);
        album = call.getString("album", album);
        try {
            JSONArray arr = call.getData().optJSONArray("artwork");
            if (arr != null && arr.length() > 0) {
                JSONObject first = arr.getJSONObject(0);
                String src = first.optString("src", "");
                int idx = src.indexOf(";base64,");
                if (idx > 0) {
                    byte[] bytes = Base64.decode(src.substring(idx + 8), Base64.DEFAULT);
                    artwork = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                }
            }
        } catch (Exception ignored) {
            // artwork is optional
        }
        refresh();
        call.resolve();
    }

    @PluginMethod
    public void setPlaybackState(PluginCall call) {
        String state = call.getString("playbackState", "none");
        playbackState = state;
        if ("none".equals(state)) {
            stopService();
        } else {
            ensureService();
            refresh();
        }
        call.resolve();
    }

    @PluginMethod
    public void setPositionState(PluginCall call) {
        Double d = call.getDouble("duration");
        Double p = call.getDouble("position");
        Double r = call.getDouble("playbackRate");
        if (d != null) duration = d;
        if (p != null) position = p;
        if (r != null) playbackRate = r;
        positionUpdatedAt = android.os.SystemClock.elapsedRealtime();
        refresh();
        call.resolve();
    }

    private void ensureService() {
        if (PlaybackService.instance != null) return;
        Context ctx = getContext();
        Intent intent = new Intent(ctx, PlaybackService.class);
        try {
            ContextCompat.startForegroundService(ctx, intent);
        } catch (Exception e) {
            // Starting a foreground service from the background can be refused; playback still continues.
        }
    }

    private void stopService() {
        PlaybackService s = PlaybackService.instance;
        if (s != null) s.shutdown();
    }

    private void refresh() {
        PlaybackService s = PlaybackService.instance;
        if (s != null) s.refresh();
    }
}
