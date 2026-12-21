package fr.repush.serv
import android.content.Intent
import android.net.Uri
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.*
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.health.connect.client.request.AggregateRequest
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import org.json.JSONObject
import org.json.JSONArray
import java.time.*

class Health76(private val a:Main){
 private val steps=HealthPermission.getReadPermission(StepsRecord::class)
 private val sleep=HealthPermission.getReadPermission(SleepSessionRecord::class)
 private val food=HealthPermission.getReadPermission(NutritionRecord::class)
 private val burn=HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class)
 private val perms=setOf(steps,sleep,food,burn)
 private var active=false
 private var reading=false
 private val request=a.registerForActivityResult(PermissionController.createRequestPermissionResultContract()){refresh()}
 fun resume(){if(active)refresh()}
 private fun emit(state:String,extra:JSONObject=JSONObject()){a.healthReply(extra.put("state",state).toString())}
 fun command(cmd:String){
  try{
   if(cmd=="stop"){active=false;emit("off");return}
   if(cmd=="install"){a.startActivity(Intent(Intent.ACTION_VIEW,Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata")));return}
   when(HealthConnectClient.getSdkStatus(a)){
    HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> {emit("install");return}
    HealthConnectClient.SDK_AVAILABLE -> Unit
    else -> {emit("unavailable");return}
   }
   when(cmd){
    "settings"->a.startActivity(Intent(if(android.os.Build.VERSION.SDK_INT>=34) "android.health.connect.action.HEALTH_HOME_SETTINGS" else "androidx.health.ACTION_HEALTH_CONNECT_SETTINGS"))
    "connect"->{active=true;request.launch(perms)}
    "read"->{active=true;refresh()}
    else->emit("ready")
   }
  }catch(e:Exception){emit("error")}
 }
 private fun refresh(){
  if(reading||!active)return
  reading=true
  a.lifecycleScope.launch {
   try {
    val c=HealthConnectClient.getOrCreate(a)
    val g=c.permissionController.getGrantedPermissions().intersect(perms)
    if(g.isEmpty()){emit("denied");return@launch}
    val metrics=buildSet<androidx.health.connect.client.aggregate.AggregateMetric<*>>{
     if(steps in g)add(StepsRecord.COUNT_TOTAL)
     if(sleep in g)add(SleepSessionRecord.SLEEP_DURATION_TOTAL)
     if(burn in g)add(TotalCaloriesBurnedRecord.ENERGY_TOTAL)
     if(food in g){add(NutritionRecord.ENERGY_TOTAL);add(NutritionRecord.PROTEIN_TOTAL);add(NutritionRecord.TOTAL_CARBOHYDRATE_TOTAL);add(NutritionRecord.TOTAL_FAT_TOTAL)}
    }
    val days=JSONObject()
    val sources=mutableSetOf<String>()
    val zone=ZoneId.systemDefault()
    val today=LocalDate.now(zone)
    for(i in 0L..6L){
     if(!active)return@launch
     val day=today.minusDays(i)
     val start=day.atStartOfDay(zone).toInstant()
     val end=if(i==0L)Instant.now() else day.plusDays(1).atStartOfDay(zone).toInstant()
     val r=c.aggregate(AggregateRequest(metrics,TimeRangeFilter.between(start,end)))
     val d=JSONObject()
     r[StepsRecord.COUNT_TOTAL]?.let{d.put("steps",it)}
     r[SleepSessionRecord.SLEEP_DURATION_TOTAL]?.let{d.put("sleep",Math.round(it.toMinutes()/6.0)/10.0)}
     r[TotalCaloriesBurnedRecord.ENERGY_TOTAL]?.let{d.put("kcalOut",Math.round(it.inKilocalories))}
     r[NutritionRecord.ENERGY_TOTAL]?.let{d.put("kcalIn",Math.round(it.inKilocalories))}
     r[NutritionRecord.PROTEIN_TOTAL]?.let{d.put("protein",Math.round(it.inGrams))}
     r[NutritionRecord.TOTAL_CARBOHYDRATE_TOTAL]?.let{d.put("carbs",Math.round(it.inGrams))}
     r[NutritionRecord.TOTAL_FAT_TOTAL]?.let{d.put("fat",Math.round(it.inGrams))}
     sources.addAll(r.dataOrigins.map{it.packageName})
     days.put(day.toString(),d)
    }
    if(active)emit("ok",JSONObject().put("days",days).put("sources",JSONArray(sources.toList())).put("granted",g.size).put("updated",System.currentTimeMillis()))
   }catch(e:SecurityException){emit("denied")}catch(e:Exception){emit("error")}finally{reading=false}
  }
 }
}