package fr.repush.app

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.media.AudioAttributes
import android.media.RingtoneManager

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        val m = getSystemService(NotificationManager::class.java)
        m.createNotificationChannel(NotificationChannel(REST, getString(R.string.ch_rest), NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
        m.createNotificationChannel(NotificationChannel(END, getString(R.string.ch_end), NotificationManager.IMPORTANCE_HIGH).apply {
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 600, 150, 600)
            setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT).build())
            setShowBadge(false)
        })
        m.createNotificationChannel(NotificationChannel(REMIND, getString(R.string.ch_remind), NotificationManager.IMPORTANCE_HIGH))
    }

    companion object {
        const val REST = "rest"
        const val END = "rest_end"
        const val REMIND = "reminders"
    }
}
