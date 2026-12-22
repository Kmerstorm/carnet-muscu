package fr.repush.app

import android.Manifest
import android.app.Notification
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
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/** Chrono de repos visible écran verrouillé. Actif seulement entre deux séries. */
class RestService : Service() {
    private val clock = Handler(Looper.getMainLooper())
    private var wake: PowerManager.WakeLock? = null
    private var end = 0L
    private var label = ""
    private val finish = Runnable { done() }

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        when (i?.action) {
            ADD -> { end = maxOf(end, System.currentTimeMillis()) + 30_000; Main.tell("rest", "{\"add\":30}") }
            SKIP -> { Main.tell("rest", "{\"skip\":true}"); quit(); return START_NOT_STICKY }
            else -> { end = i?.getLongExtra("end", 0) ?: 0; label = i?.getStringExtra("label") ?: "" }
        }
        val left = end - System.currentTimeMillis()
        try {
            ServiceCompat.startForeground(this, ID, note(), if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH else 0)
        } catch (e: Exception) { quit(); return START_NOT_STICKY }
        if (left <= 0) { quit(); return START_NOT_STICKY }
        NotificationManagerCompat.from(this).cancel(ID + 1)
        wake?.let { if (it.isHeld) it.release() }
        wake = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "repush:rest").apply { setReferenceCounted(false); acquire(minOf(left + 5_000, 30 * 60_000L)) }
        clock.removeCallbacks(finish)
        clock.postDelayed(finish, left)
        return START_NOT_STICKY
    }

    private fun act(a: String) = PendingIntent.getService(this, a.hashCode(), Intent(this, RestService::class.java).setAction(a), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    private fun note(): Notification = NotificationCompat.Builder(this, App.REST).setSmallIcon(R.drawable.ic_stat)
        .setContentTitle("Repos").setContentText(label.ifBlank { "Série suivante" })
        .setWhen(end).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true)
        .setOngoing(true).setOnlyAlertOnce(true).setSilent(true).setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setCategory(NotificationCompat.CATEGORY_STOPWATCH).setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
        .setContentIntent(open(this)).addAction(0, "+30 s", act(ADD)).addAction(0, "Passer", act(SKIP)).build()

    private fun done() {
        /* Dans l'appli ouverte, l'écran, le son et la vibration du carnet suffisent. */
        if (!Main.visible && allowed(this)) try {
            NotificationManagerCompat.from(this).notify(ID + 1, NotificationCompat.Builder(this, App.END).setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("C’est reparti").setContentText(label.ifBlank { "Repos terminé" }).setAutoCancel(true).setTimeoutAfter(5 * 60_000L)
                .setPriority(NotificationCompat.PRIORITY_HIGH).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setContentIntent(open(this)).build())
        } catch (_: SecurityException) {}
        quit()
    }

    private fun quit() {
        clock.removeCallbacks(finish)
        wake?.let { if (it.isHeld) it.release() }
        wake = null
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        clock.removeCallbacks(finish)
        wake?.let { if (it.isHeld) it.release() }
        super.onDestroy()
    }

    companion object {
        const val ID = 41
        const val ADD = "fr.repush.app.ADD"
        const val SKIP = "fr.repush.app.SKIP"

        fun open(c: Context): PendingIntent = PendingIntent.getActivity(c, 1, Intent(c, Main::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)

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
