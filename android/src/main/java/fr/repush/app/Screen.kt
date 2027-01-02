package fr.repush.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.provider.Settings
import android.util.Base64
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.WindowManager
import android.webkit.*
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.lang.ref.WeakReference

/** REPUSH : l'interface est embarquée dans l'appli et servie depuis une adresse locale sécurisée. */
class Screen : ComponentActivity() {
    private lateinit var frame: FrameLayout
    private var page: WebView? = null
    private lateinit var health: Health
    private lateinit var billing: Billing
    private var picker: ValueCallback<Array<Uri>>? = null
    private var pending: ByteArray? = null
    private var crashes = 0
    private var day = false
    private var drawn = false

    private val pick = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        picker?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r.resultCode, r.data)); picker = null
    }
    private val save = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val data = pending; pending = null
        val to = r.data?.data
        if (r.resultCode == RESULT_OK && to != null && data != null) try {
            contentResolver.openOutputStream(to, "wt")!!.use { it.write(data) }
            Toast.makeText(this, "Fichier enregistré", Toast.LENGTH_SHORT).show()
        } catch (_: Exception) { Toast.makeText(this, "Échec de l’enregistrement", Toast.LENGTH_LONG).show() }
    }
    private val askNotif = registerForActivityResult(ActivityResultContracts.RequestPermission()) { tell("notif", notifState()) }

    /** Une page de l'appli, jamais un site externe ni une page intégrée. */
    private fun inside(url: String?) = url != null && url.startsWith(HOME) && !url.contains("/../")

    override fun onCreate(b: Bundle?) {
        day = getSharedPreferences("logo", MODE_PRIVATE).getBoolean("day", false)
        if (day) setTheme(R.style.RepushDay)
        enableEdgeToEdge()
        super.onCreate(b)
        current = WeakReference(this)
        frame = FrameLayout(this).apply { setBackgroundColor(if (day) DAY else NIGHT) }
        setContentView(frame)
        ViewCompat.setOnApplyWindowInsetsListener(frame) { v, i ->
            val s = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
            v.setPadding(s.left, s.top, s.right, s.bottom); WindowInsetsCompat.CONSUMED
        }
        theme(!day)
        hold()
        health = Health(this)
        billing = Billing(this)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val w = page
                if (w == null) { moveTaskToBack(true); return }
                w.evaluateJavascript("window.back84?window.back84():false") { done ->
                    if (done == "\"exit\"") moveTaskToBack(true) else if (done != "true") { if (w.canGoBack()) w.goBack() else moveTaskToBack(true) }
                }
            }
        })
        start(join(intent) ?: HOME)
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); join(i)?.let { page?.loadUrl(it) } }

    private fun join(i: Intent?): String? {
        val u = i?.data ?: return null
        if (u.scheme != "repush" || u.host != "join") return null
        val code = u.getQueryParameter("code") ?: return null
        return if (code.matches(Regex("[a-fA-F0-9-]{36}"))) "$HOME?join=$code" else null
    }

    override fun onResume() { super.onResume(); visible = true; page?.onResume(); health.resume() }
    override fun onPause() { visible = false; super.onPause() }
    override fun onStop() { super.onStop(); if (!isChangingConfigurations) logo() }

    /** Logo choisi dans les réglages. Il change quand l'appli passe en arrière-plan, pour ne jamais la fermer pendant l'usage. */
    private fun logo() {
        val light = getSharedPreferences("logo", MODE_PRIVATE).getBoolean("light", false)
        /* Android referme l'appli en changeant de logo : jamais pendant un repos, ce sera à la sortie suivante. */
        if (light == lightLogo() || RestService.running) return
        val names = listOf("$PACK.Main" to !light, "$PACK.MainLight" to light).sortedByDescending { it.second }
        for ((name, on) in names) packageManager.setComponentEnabledSetting(ComponentName(packageName, name),
            if (on) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
    }
    private fun lightLogo() = packageManager.getComponentEnabledSetting(ComponentName(packageName, "$PACK.MainLight")) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
    override fun onDestroy() {
        if (current?.get() === this) current = null
        billing.close(); page?.destroy(); page = null
        super.onDestroy()
    }

    /** L'écran d'ouverture d'Android reste en place jusqu'à la première image de la page (0,8 s au plus) : pas de vide entre les deux. */
    private fun hold() {
        val until = SystemClock.uptimeMillis() + 800
        frame.viewTreeObserver.addOnPreDrawListener(object : ViewTreeObserver.OnPreDrawListener {
            override fun onPreDraw(): Boolean {
                if (!drawn && page != null && SystemClock.uptimeMillis() < until) { frame.postInvalidateDelayed(16); return false }
                frame.viewTreeObserver.removeOnPreDrawListener(this); return true
            }
        })
    }

    /** Thème du prochain lancement : Android ouvre l'appli directement dans la bonne couleur. */
    private fun remember(light: Boolean) {
        val p = getSharedPreferences("logo", MODE_PRIVATE)
        if (p.getBoolean("day", false) != light) p.edit().putBoolean("day", light).apply()
        if (Build.VERSION.SDK_INT >= 31) try { splashScreen.setSplashScreenTheme(if (light) R.style.RepushDay else R.style.Repush) } catch (_: Exception) {}
    }

    private fun theme(dark: Boolean) {
        val c = if (dark) NIGHT else DAY
        frame.setBackgroundColor(c); page?.setBackgroundColor(c)
        WindowCompat.getInsetsController(window, frame).apply { isAppearanceLightStatusBars = !dark; isAppearanceLightNavigationBars = !dark }
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
    }

    private val assets84 by lazy {
        WebViewAssetLoader.Builder().addPathHandler("/assets/") { path ->
            val p = if (path.endsWith("/") || path.isEmpty()) path + "index.html" else path
            try {
                val type = TYPES[p.substringAfterLast('.')] ?: "application/octet-stream"
                WebResourceResponse(type, if (type.startsWith("text") || type.contains("json")) "utf-8" else null, 200, "OK", mapOf("Cache-Control" to "no-cache", "Access-Control-Allow-Origin" to "https://appassets.androidplatform.net"), assets.open("web/$p"))
            } catch (_: Exception) { WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), ByteArrayInputStream(ByteArray(0))) }
        }.build()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun start(url: String) {
        val w = try { WebView(this) } catch (_: Exception) {
            AlertDialog.Builder(this).setTitle("REPUSH").setMessage("Android System WebView est absent ou en cours de mise à jour. Mets-le à jour dans le Play Store, puis rouvre REPUSH.").setPositiveButton("OK") { _, _ -> finish() }.show(); return
        }
        page = w
        if (applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE != 0) WebView.setWebContentsDebuggingEnabled(true)
        frame.addView(w, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        w.setBackgroundColor(if (day) DAY else NIGHT)
        w.overScrollMode = WebView.OVER_SCROLL_NEVER
        w.settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true
            allowFileAccess = false; allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            mediaPlaybackRequiresUserGesture = false
            textZoom = (resources.configuration.fontScale * 100).toInt().coerceIn(85, 115)
            userAgentString = "$userAgentString RepushAndroid75 RepushHealth76 RepushHealth78 RepushStore/${packageManager.getPackageInfo(packageName, 0).versionName}"
        }
        w.webViewClient = object : WebViewClient() {
            override fun onPageCommitVisible(v: WebView, url: String) { drawn = true; frame.invalidate() }
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = assets84.shouldInterceptRequest(r.url)
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                val u = r.url
                if (!r.isForMainFrame) return u.scheme != "https"
                if (inside(u.toString())) return false
                if (r.hasGesture() || u.scheme == "mailto") outside(u)
                return true
            }
            override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean {
                frame.removeView(v); v.destroy(); page = null
                if (++crashes <= 3) start(HOME) else finish()
                return true
            }
        }
        w.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(v: WebView, cb: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                if (!inside(v.url)) return false
                picker?.onReceiveValue(null); picker = cb
                try { pick.launch(p.createIntent()) } catch (_: Exception) { picker = null; cb.onReceiveValue(null) }
                return true
            }
            override fun onJsConfirm(v: WebView, url: String?, message: String?, r: JsResult): Boolean {
                if (isFinishing) { r.cancel(); return true }
                AlertDialog.Builder(this@Screen).setTitle("REPUSH").setMessage(message).setPositiveButton("Confirmer") { _, _ -> r.confirm() }.setNegativeButton("Annuler") { _, _ -> r.cancel() }.setOnCancelListener { r.cancel() }.show()
                return true
            }
            override fun onJsPrompt(v: WebView, url: String?, message: String?, value: String?, r: JsPromptResult): Boolean {
                if (message == null || !message.startsWith("repush.")) return false
                if (!inside(url) || !inside(v.url)) { r.cancel(); return true }
                try { r.confirm(bridge(message, value ?: "")) } catch (_: Exception) { r.cancel() }
                return true
            }
        }
        w.loadUrl(url)
    }

    private fun outside(u: Uri) {
        try {
            when (u.scheme) {
                "https", "http" -> startActivity(Intent(Intent.ACTION_VIEW, u))
                "mailto" -> startActivity(Intent(Intent.ACTION_SENDTO, u))
            }
        } catch (_: Exception) { Toast.makeText(this, "Aucune appli pour ouvrir ce lien", Toast.LENGTH_LONG).show() }
    }

    private fun notifState() = when {
        RestService.allowed(this) -> "\"granted\""
        Build.VERSION.SDK_INT >= 33 && (!asked() || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) -> "\"default\""
        else -> "\"denied\""
    }
    private fun asked() = getPreferences(MODE_PRIVATE).getBoolean("notif", false)
    private fun ask() {
        if (Build.VERSION.SDK_INT < 33 || RestService.allowed(this)) { tell("notif", notifState()); return }
        if (asked() && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) { startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)); return }
        getPreferences(MODE_PRIVATE).edit().putBoolean("notif", true).apply()
        askNotif.launch(Manifest.permission.POST_NOTIFICATIONS)
    }

    private fun bridge(channel: String, value: String): String {
        if (channel == "repush.health76") { health.command(value); return "ok" }
        if (channel == "repush.save75") return file(if (value.startsWith("pdf:")) "REPUSH-Nutrition.pdf" else "REPUSH-carnet.json", if (value.startsWith("pdf:")) "application/pdf" else "application/json", value.substring(4))
        if (channel != "repush.app") throw IllegalArgumentException()
        val q = JSONObject(value)
        return when (q.getString("cmd")) {
            "rest" -> { RestService.start(this, q.getLong("end"), q.optString("label")); if (!asked() && !RestService.allowed(this)) ask(); "ok" }
            "restStop" -> { RestService.stop(this); "ok" }
            "remind" -> { Reminders.save(this, q.getJSONArray("list")); "ok" }
            "notif" -> notifState()
            "logo" -> { val p = getSharedPreferences("logo", MODE_PRIVATE); if (q.has("light")) p.edit().putBoolean("light", q.getBoolean("light")).apply(); if (p.getBoolean("light", false)) "light" else "dark" }
            "askNotif" -> { ask(); "ok" }
            "theme" -> { drawn = true; theme(q.getBoolean("dark")); if (q.has("start")) remember(!q.getBoolean("start")); "ok" }
            "awake" -> { if (q.getBoolean("on")) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); "ok" }
            "share" -> { startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, q.getString("text").take(20_000)).putExtra(Intent.EXTRA_SUBJECT, q.optString("title")), null)); "ok" }
            "file" -> file(q.getString("name"), q.getString("type"), q.getString("data"))
            "products" -> { billing.products(); "ok" }
            "buy" -> { billing.buy(q.getString("product"), q.getString("plan"), q.getString("account").take(64)); "ok" }
            "restore" -> { billing.restore(q.optBoolean("asked")); "ok" }
            "apps" -> org.json.JSONArray(KNOWN.filter { packageManager.getLaunchIntentForPackage(it) != null }).toString()
            "openApp" -> { val p = q.getString("pkg"); val i = if (p in KNOWN) packageManager.getLaunchIntentForPackage(p) else null
                if (i != null) startActivity(i) else if (p in KNOWN) outside(Uri.parse("https://play.google.com/store/apps/details?id=$p")); "ok" }
            "workouts" -> { health.workouts(q.getJSONArray("list")); "ok" }
            "workoutDel" -> { health.forget(q.getString("id")); "ok" }
            "manage" -> { outside(Uri.parse("https://play.google.com/store/account/subscriptions?package=$packageName")); "ok" }
            else -> throw IllegalArgumentException()
        }
    }

    private fun file(name: String, type: String, data: String): String {
        if (pending != null || data.length > 40_000_000 || !name.matches(Regex("[\\p{L}0-9 ._()-]{1,90}"))) throw IllegalArgumentException()
        pending = Base64.decode(data, Base64.DEFAULT)
        try { save.launch(Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name)) } catch (e: Exception) { pending = null; throw e }
        return "ok"
    }

    fun tellPage(channel: String, json: String) = tell(channel, json)
    fun healthReply(json: String) = js("window.receive76&&window.receive76(${JSONObject.quote(json)})")

    private fun js(code: String) = runOnUiThread { page?.let { if (inside(it.url)) it.evaluateJavascript(code, null) } }

    companion object {
        private const val PACK = "fr.repush.app"
        const val HOME = "https://appassets.androidplatform.net/assets/repush-serv/"
        const val WEB = "https://kmerstorm.github.io/carnet-muscu/repush-serv/"
        /* Applis connues qui échangent avec Health Connect : liste identique dans le manifeste (queries). */
        private val KNOWN = setOf("com.huami.watch.hmwatchmanager", "com.xiaomi.hm.health", "com.xiaomi.wearable", "com.myfitnesspal.android", "com.sec.android.app.shealth", "com.fitbit.FitbitMobile", "com.google.android.apps.fitness", "com.garmin.android.apps.connectmobile", "com.withings.wiscale2", "com.ouraring.oura", "com.whoop.android", "fi.polar.polarflow", "com.strava", "com.sillens.shapeupclub", "com.yazio.android", "com.fatsecret.android", "com.cronometer.android.gold")
        private val NIGHT = Color.rgb(8, 9, 12)
        private val DAY = Color.rgb(222, 239, 255)
        private val TYPES = mapOf("html" to "text/html", "js" to "text/javascript", "css" to "text/css", "json" to "application/json", "webmanifest" to "application/manifest+json", "svg" to "image/svg+xml",
            "png" to "image/png", "jpg" to "image/jpeg", "jpeg" to "image/jpeg", "webp" to "image/webp", "gif" to "image/gif", "ttf" to "font/ttf", "woff2" to "font/woff2", "woff" to "font/woff", "mp4" to "video/mp4")
        @Volatile var visible = false
        private var current: WeakReference<Screen>? = null

        /** Message vers la page : window.native84(canal, donnée). */
        fun tell(channel: String, json: String) { current?.get()?.js("window.native84&&window.native84(${JSONObject.quote(channel)},$json)") }
    }
}
