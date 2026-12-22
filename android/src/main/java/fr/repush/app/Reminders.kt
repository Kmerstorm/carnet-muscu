package fr.repush.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalTime
import java.time.ZonedDateTime

/** Rappels hebdomadaires (séance, hydratation, coucher). Heure approximative : aucune autorisation d'alarme exacte n'est demandée. */
class Reminders : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        if (i.action == FIRE) {
            val item = list(c).firstOrNull { it.getString("id") == i.getStringExtra("id") }
            if (item != null && RestService.allowed(c)) try {
                NotificationManagerCompat.from(c).notify(("r" + item.getString("id").trimEnd { it.isDigit() }).hashCode(), NotificationCompat.Builder(c, App.REMIND).setSmallIcon(R.drawable.ic_stat)
                    .setContentTitle(item.optString("title", "REPUSH")).setContentText(item.optString("text")).setAutoCancel(true)
                    .setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_REMINDER).setContentIntent(RestService.open(c)).build())
            } catch (_: SecurityException) {}
        }
        plan(c)
    }

    companion object {
        private const val FIRE = "fr.repush.app.REMIND"
        private val ID = Regex("workout|sleep|water([0-9]|1[0-9])?")
        private fun store(c: Context) = c.getSharedPreferences("reminders", Context.MODE_PRIVATE)

        private fun list(c: Context): List<JSONObject> = try {
            val a = JSONArray(store(c).getString("list", "[]"))
            (0 until a.length()).map { a.getJSONObject(it) }.filter { ID.matches(it.getString("id")) }
        } catch (_: Exception) { emptyList() }

        fun save(c: Context, items: JSONArray) {
            store(c).edit().putString("list", items.toString()).apply()
            plan(c)
        }

        private fun pending(c: Context, id: String) = PendingIntent.getBroadcast(c, id.hashCode(), Intent(c, Reminders::class.java).setAction(FIRE).putExtra("id", id), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

        fun plan(c: Context) {
            val alarms = c.getSystemService(AlarmManager::class.java)
            val items = list(c)
            val before = store(c).getStringSet("ids", emptySet()).orEmpty()
            for (id in before + items.map { it.getString("id") }) {
                val p = pending(c, id)
                alarms.cancel(p)
                val at = items.firstOrNull { it.getString("id") == id }?.let { next(it) } ?: continue
                alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p)
            }
            store(c).edit().putStringSet("ids", items.map { it.getString("id") }.toSet()).apply()
        }

        /** Prochaine échéance, lundi = 0. */
        fun next(item: JSONObject, now: ZonedDateTime = ZonedDateTime.now()): Long? {
            val time = try { LocalTime.parse(item.getString("time")) } catch (_: Exception) { return null }
            val d = item.optJSONArray("days")
            val days = if (d == null) (0..6).toSet() else (0 until d.length()).map { d.getInt(it) }.toSet()
            for (n in 0L..7L) {
                val at = now.toLocalDate().plusDays(n).atTime(time).atZone(now.zone)
                if (at.dayOfWeek.value - 1 in days && at.isAfter(now.plusSeconds(20))) return at.toInstant().toEpochMilli()
            }
            return null
        }
    }
}
