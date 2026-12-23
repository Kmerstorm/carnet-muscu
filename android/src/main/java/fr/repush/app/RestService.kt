package fr.repush.app

import android.Manifest
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import androidx.annotation.RequiresApi
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/** Chrono de repos visible écran verrouillé. Actif seulement entre deux séries. */
class RestService : Service() {
    private val clock = Handler(Looper.getMainLooper())
    private var wake: PowerManager.WakeLock? = null
    private var end = 0L
    private var begin = 0L
    private var label = ""
    private val finish = Runnable { done() }
    private val tick = object : Runnable {
        override fun run() {
            val left = end - System.currentTimeMillis()
            if (left <= 300) return
            try { NotificationManagerCompat.from(this@RestService).notify(ID, note()) } catch (_: SecurityException) {} catch (_: Exception) {}
            clock.postDelayed(this, next(left))
        }
    }
    /* Juste après le changement de seconde affichée. */
    private fun next(left: Long) = (left - 1) % 1000 + 20

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        when (i?.action) {
            ADD -> { end = maxOf(end, System.currentTimeMillis()) + 30_000; Screen.tell("rest", "{\"add\":30}") }
            SKIP -> { Screen.tell("rest", "{\"skip\":true}"); quit(); return START_NOT_STICKY }
            else -> {
                val now = System.currentTimeMillis(); val asked = i?.getLongExtra("end", 0) ?: 0
                /* +30 s demandé dans l'appli : la barre garde son point de départ. Sinon, nouveau repos. */
                if (end <= now || kotlin.math.abs(asked - end) > 31_000) begin = now
                end = asked; label = i?.getStringExtra("label") ?: ""
            }
        }
        if (begin == 0L) begin = System.currentTimeMillis()
        val left = end - System.currentTimeMillis()
        try {
            ServiceCompat.startForeground(this, ID, note(), if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH else 0)
        } catch (e: Exception) { android.util.Log.w("RepushRest", "chrono impossible", e); quit(); return START_NOT_STICKY }
        if (left <= 0) { quit(); return START_NOT_STICKY }
        NotificationManagerCompat.from(this).cancel(ID + 1)
        wake?.let { if (it.isHeld) it.release() }
        wake = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "repush:rest").apply { setReferenceCounted(false); acquire(minOf(left + 5_000, 30 * 60_000L)) }
        clock.removeCallbacks(finish)
        clock.postDelayed(finish, left)
        clock.removeCallbacks(tick)
        clock.postDelayed(tick, next(left))
        return START_NOT_STICKY
    }

    private fun act(a: String) = PendingIntent.getService(this, a.hashCode(), Intent(this, RestService::class.java).setAction(a), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    private fun left() = maxOf(0L, end - System.currentTimeMillis())
    private fun permille() = (left() * 1000 / maxOf(1L, end - begin)).toInt().coerceIn(0, 1000)
    private fun digits(): String { val t = ((left() + 999) / 1000).toInt(); return "%d:%02d".format(java.util.Locale.ROOT, t / 60, t % 60) }

    /* Android 16 : « mise à jour en direct », affichée en grand écran verrouillé et dans la barre d'état. Avant : carte REPUSH. */
    private fun note(): Notification {
        if (Build.VERSION.SDK_INT >= 36 && getSystemService(NotificationManager::class.java).canPostPromotedNotifications()) try { return live() } catch (e: Exception) { android.util.Log.w("RepushRest", "affichage en direct refusé", e) }
        return NotificationCompat.Builder(this, App.REST).setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("Repos · " + digits()).setContentText(label.ifBlank { "Série suivante" })
            .setCustomContentView(card(R.layout.rest_small)).setCustomBigContentView(card(R.layout.rest_big))
            .setStyle(NotificationCompat.DecoratedCustomViewStyle()).setColor(ACCENT)
            .setWhen(end).setShowWhen(false)
            .setOngoing(true).setOnlyAlertOnce(true).setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH).setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setContentIntent(open(this)).addAction(0, "+30 s", act(ADD)).addAction(0, "Passer", act(SKIP)).build()
    }

    private fun card(layout: Int) = RemoteViews(packageName, layout).apply {
        setChronometer(R.id.rest_time, SystemClock.elapsedRealtime() + left(), null, true)
        setChronometerCountDown(R.id.rest_time, true)
        setProgressBar(R.id.rest_bar, 1000, permille(), false)
        setTextViewText(R.id.rest_next, label)
        setViewVisibility(R.id.rest_next, if (label.isBlank()) View.GONE else View.VISIBLE)
    }

    @RequiresApi(36)
    private fun live(): Notification {
        val icon = android.graphics.drawable.Icon.createWithResource(this, R.drawable.ic_stat)
        val style = Notification.ProgressStyle().addProgressSegment(Notification.ProgressStyle.Segment(1000).setColor(ACCENT)).setProgress(permille()).setStyledByProgress(true)
        return Notification.Builder(this, App.REST).setSmallIcon(icon).setColor(ACCENT)
            .setContentTitle(digits() + " de repos").setContentText(label.ifBlank { "Série suivante" })
            .setStyle(style).setShortCriticalText(digits()).setWhen(end).setShowWhen(false)
            .setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PUBLIC)
            .setCategory(Notification.CATEGORY_STOPWATCH).setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
            .setContentIntent(open(this))
            .addAction(Notification.Action.Builder(null as android.graphics.drawable.Icon?, "+30 s", act(ADD)).build())
            .addAction(Notification.Action.Builder(null as android.graphics.drawable.Icon?, "Passer", act(SKIP)).build())
            .addExtras(android.os.Bundle().apply { putBoolean("android.requestPromotedOngoing", true) }).build()
    }

    private fun done() {
        /* Dans l'appli ouverte, l'écran, le son et la vibration du carnet suffisent. */
        if (!Screen.visible && allowed(this)) try {
            NotificationManagerCompat.from(this).notify(ID + 1, NotificationCompat.Builder(this, App.END).setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("C’est reparti").setContentText(label.ifBlank { "Repos terminé" }).setAutoCancel(true).setTimeoutAfter(5 * 60_000L)
                .setPriority(NotificationCompat.PRIORITY_HIGH).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(open(this)).build())
        } catch (_: SecurityException) {}
        quit()
    }

    private fun quit() {
        clock.removeCallbacks(finish)
        clock.removeCallbacks(tick)
        wake?.let { if (it.isHeld) it.release() }
        wake = null
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onCreate() { super.onCreate(); running = true }
    override fun onDestroy() {
        running = false
        clock.removeCallbacks(finish)
        clock.removeCallbacks(tick)
        wake?.let { if (it.isHeld) it.release() }
        super.onDestroy()
    }

    companion object {
        /** Un repos est en cours : l'appli ne doit pas être refermée. */
        @Volatile var running = false
            private set
        const val ID = 41
        private val ACCENT = 0xFF2F7BF6.toInt()
        const val ADD = "fr.repush.app.ADD"
        const val SKIP = "fr.repush.app.SKIP"

        fun open(c: Context): PendingIntent = PendingIntent.getActivity(c, 1, Intent(c, Screen::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)

        fun allowed(c: Context) = NotificationManagerCompat.from(c).areNotificationsEnabled() &&
            (Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)

        fun start(c: Context, end: Long, label: String) {
            if (end <= System.currentTimeMillis()) return stop(c)
            try { ContextCompat.startForegroundService(c, Intent(c, RestService::class.java).putExtra("end", end).putExtra("label", label.take(120))) } catch (_: Exception) {}
        }

        fun stop(c: Context) {
            c.stopService(Intent(c, RestService::class.java))
            NotificationManagerCompat.from(c).cancel(ID + 1)
        }
    }
}
