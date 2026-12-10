package com.ibfix.odsipur.media;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.media.session.MediaButtonReceiver;
import com.ibfix.odsipur.MainActivity;
import com.ibfix.odsipur.R;

/** Foreground service that owns the MediaSession and the media notification. */
public class PlaybackService extends Service {

    static PlaybackService instance;

    private static final String CHANNEL_ID = "narration";
    private static final int NOTIFICATION_ID = 4417;

    private MediaSessionCompat session;
    private PowerManager.WakeLock wakeLock;
    private boolean foreground = false;

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm != null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "הקראת סיפורים", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("פקדי ההשמעה של הסיפור");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }

        session = new MediaSessionCompat(this, "OdSipur");
        session.setCallback(new MediaSessionCompat.Callback() {
            @Override public void onPlay() { MediaSessionPlugin.emitAction("play", null); }
            @Override public void onPause() { MediaSessionPlugin.emitAction("pause", null); }
            @Override public void onStop() { MediaSessionPlugin.emitAction("pause", null); }
            @Override public void onSkipToNext() { MediaSessionPlugin.emitAction("nexttrack", null); }
            @Override public void onSkipToPrevious() { MediaSessionPlugin.emitAction("previoustrack", null); }
            @Override public void onFastForward() { MediaSessionPlugin.emitAction("seekforward", null); }
            @Override public void onRewind() { MediaSessionPlugin.emitAction("seekbackward", null); }
            @Override public void onSeekTo(long pos) { MediaSessionPlugin.emitAction("seekto", pos / 1000.0); }
        });
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        session.setSessionActivity(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        session.setActive(true);

        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "OdSipur:narration");
            wakeLock.setReferenceCounted(false);
        }

        goForeground();
        refresh();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // Must call startForeground promptly after startForegroundService.
        goForeground();
        MediaButtonReceiver.handleIntent(session, intent);
        return START_NOT_STICKY;
    }

    private void goForeground() {
        if (foreground) return;
        Notification n = buildNotification();
        int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK : 0;
        ServiceCompat.startForeground(this, NOTIFICATION_ID, n, type);
        foreground = true;
    }

    /** Re-read the plugin state and update the session, notification and wake lock. */
    void refresh() {
        if (session == null) return;
        boolean playing = "playing".equals(MediaSessionPlugin.playbackState);

        MediaMetadataCompat.Builder meta = new MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE, MediaSessionPlugin.title)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, MediaSessionPlugin.artist)
            .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, MediaSessionPlugin.album)
            .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, (long) (MediaSessionPlugin.duration * 1000));
        if (MediaSessionPlugin.artwork != null) {
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_ART, MediaSessionPlugin.artwork);
        }
        session.setMetadata(meta.build());

        long actions = PlaybackStateCompat.ACTION_PLAY | PlaybackStateCompat.ACTION_PAUSE
            | PlaybackStateCompat.ACTION_PLAY_PAUSE | PlaybackStateCompat.ACTION_SEEK_TO
            | PlaybackStateCompat.ACTION_FAST_FORWARD | PlaybackStateCompat.ACTION_REWIND
            | PlaybackStateCompat.ACTION_SKIP_TO_NEXT | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
            | PlaybackStateCompat.ACTION_STOP;
        session.setPlaybackState(new PlaybackStateCompat.Builder()
            .setActions(actions)
            .setState(playing ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED,
                (long) (MediaSessionPlugin.position * 1000),
                playing ? (float) MediaSessionPlugin.playbackRate : 0f,
                MediaSessionPlugin.positionUpdatedAt > 0 ? MediaSessionPlugin.positionUpdatedAt : android.os.SystemClock.elapsedRealtime())
            .build());

        if (wakeLock != null) {
            if (playing && !wakeLock.isHeld()) wakeLock.acquire(3 * 60 * 60 * 1000L);
            else if (!playing && wakeLock.isHeld()) wakeLock.release();
        }

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(NOTIFICATION_ID, buildNotification());
    }

    private Notification buildNotification() {
        boolean playing = "playing".equals(MediaSessionPlugin.playbackState);
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent content = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_moon)
            .setContentTitle(MediaSessionPlugin.title)
            .setContentText("עוד סיפור")
            .setContentIntent(content)
            .setDeleteIntent(MediaButtonReceiver.buildMediaButtonPendingIntent(this, PlaybackStateCompat.ACTION_STOP))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setSilent(true)
            .setOngoing(playing)
            .setColor(0xFF141B57);
        if (MediaSessionPlugin.artwork != null) b.setLargeIcon(MediaSessionPlugin.artwork);

        b.addAction(R.drawable.ic_media_rewind, "אחורה 10 שניות",
            MediaButtonReceiver.buildMediaButtonPendingIntent(this, PlaybackStateCompat.ACTION_REWIND));
        if (playing) {
            b.addAction(R.drawable.ic_media_pause, "השהיה",
                MediaButtonReceiver.buildMediaButtonPendingIntent(this, PlaybackStateCompat.ACTION_PAUSE));
        } else {
            b.addAction(R.drawable.ic_media_play, "נגן",
                MediaButtonReceiver.buildMediaButtonPendingIntent(this, PlaybackStateCompat.ACTION_PLAY));
        }
        b.addAction(R.drawable.ic_media_forward, "קדימה 10 שניות",
            MediaButtonReceiver.buildMediaButtonPendingIntent(this, PlaybackStateCompat.ACTION_FAST_FORWARD));

        b.setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
            .setMediaSession(session != null ? session.getSessionToken() : null)
            .setShowActionsInCompactView(0, 1, 2));
        return b.build();
    }

    void shutdown() {
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        foreground = false;
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        // The user swiped the app away: stop narration and remove the notification.
        shutdown();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        if (session != null) {
            session.setActive(false);
            session.release();
            session = null;
        }
        if (instance == this) instance = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
