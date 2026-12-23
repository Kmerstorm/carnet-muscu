package fr.repush.app

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

/** Explication affichée par Health Connect. */
class Rationale : ComponentActivity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val dp = resources.displayMetrics.density
        val pad = (24 * dp).toInt()
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(pad, pad, pad, pad) }
        fun text(s: String, size: Float) = TextView(this).apply { text = s; textSize = size; setTextColor(-1); setPadding(0, 0, 0, pad) }
        box.addView(text(getString(R.string.health_title), 26f))
        box.addView(text(getString(R.string.health_text), 16f))
        box.addView(Button(this).apply { text = getString(R.string.privacy); setOnClickListener { try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Screen.WEB + "legal/confidentialite.html"))) } catch (_: Exception) {} } })
        val page = ScrollView(this).apply { addView(box) }
        setContentView(page)
        ViewCompat.setOnApplyWindowInsetsListener(page) { v, i ->
            val s = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            v.setPadding(s.left, s.top, s.right, s.bottom); WindowInsetsCompat.CONSUMED
        }
    }
}
