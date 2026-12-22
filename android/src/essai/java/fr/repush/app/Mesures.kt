package fr.repush.app

import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.records.*
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.units.*
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import java.time.*

/** Écrit des mesures fictives d'hier dans Health Connect. « a » : montre et repas complets ; « b » : autre appli qui recopie un repas. */
class Mesures : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val kind = intent.getStringExtra("jeu")
        if (kind == "repos") { RestService.start(this, System.currentTimeMillis() + 240_000, "Développé couché — série 3 · 80 kg × 8"); finish(); return }
        lifecycleScope.launch {
            try {
                val zone = ZoneId.systemDefault(); val day = LocalDate.now(zone).minusDays(1)
                fun at(d: LocalDate, h: Int, m: Int = 0) = d.atTime(h, m).atZone(zone).toInstant()
                val off = zone.rules.getOffset(Instant.now())
                fun meal(h: Int, kcal: Double?, p: Double, c: Double, f: Double) = NutritionRecord(startTime = at(day, h), startZoneOffset = off, endTime = at(day, h, 20), endZoneOffset = off, metadata = Metadata.manualEntry(),
                    energy = kcal?.let { Energy.kilocalories(it) }, protein = Mass.grams(p), totalCarbohydrate = Mass.grams(c), totalFat = Mass.grams(f))
                fun steps(h: Int, n: Long) = StepsRecord(startTime = at(day, h), startZoneOffset = off, endTime = at(day, h, 50), endZoneOffset = off, count = n, metadata = Metadata.manualEntry())
                val list: List<Record> = if (kind == "a") listOf(
                    meal(8, 500.0, 30.0, 60.0, 15.0), meal(12, 700.0, 50.0, 80.0, 20.0), meal(16, 0.0, 0.0, 0.0, 0.0), meal(20, 800.0, 60.0, 70.0, 30.0), steps(10, 4000), steps(15, 3000),
                    SleepSessionRecord(startTime = at(day.minusDays(1), 23), startZoneOffset = off, endTime = at(day, 7), endZoneOffset = off, metadata = Metadata.manualEntry()))
                else listOf(meal(12, 700.0, 50.0, 80.0, 20.0), steps(10, 4000), WeightRecord(time = at(day, 7), zoneOffset = off, weight = Mass.kilograms(77.4), metadata = Metadata.manualEntry()))
                HealthConnectClient.getOrCreate(this@Mesures).insertRecords(list)
                Log.i("RepushMesures", "écrit $kind ${list.size}")
            } catch (e: Exception) { Log.e("RepushMesures", "échec", e) }
            finish()
        }
    }
}
