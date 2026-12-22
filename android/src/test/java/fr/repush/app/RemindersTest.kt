package fr.repush.app
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.time.*

class RemindersTest {
    private val paris = ZoneId.of("Europe/Paris")
    private fun at(s: String) = LocalDateTime.parse(s).atZone(paris)
    private fun next(json: String, now: String) = Reminders.next(JSONObject(json), at(now))?.let { Instant.ofEpochMilli(it).atZone(paris).toLocalDateTime().toString() }
    @Test fun plusTardAujourdhui() = assertEquals("2026-12-22T18:00", next("{\"time\":\"18:00\",\"days\":[1]}", "2026-12-22T10:00"))
    @Test fun semaineSuivante() = assertEquals("2026-12-29T18:00", next("{\"time\":\"18:00\",\"days\":[1]}", "2026-12-22T18:00"))
    @Test fun quotidienDemain() = assertEquals("2026-12-23T09:00", next("{\"time\":\"09:00\"}", "2026-12-22T10:00"))
    @Test fun changementHeure() = assertEquals("2026-10-25T09:00", next("{\"time\":\"09:00\"}", "2026-10-24T10:00"))
    @Test fun aucunJour() = assertNull(next("{\"time\":\"09:00\",\"days\":[]}", "2026-12-22T10:00"))
    @Test fun heureInvalide() = assertNull(next("{\"time\":\"\"}", "2026-12-22T10:00"))
}
