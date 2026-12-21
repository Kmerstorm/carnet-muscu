package fr.repush.serv
import android.content.Intent
import android.net.Uri
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.*
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.records.metadata.DataOrigin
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
 private var selected=""
 private var pending=false
 private val request=a.registerForActivityResult(PermissionController.createRequestPermissionResultContract()){refresh()}
 fun resume(){if(active)refresh()}
 private fun emit(state:String,extra:JSONObject=JSONObject()){a.healthReply(extra.put("state",state).toString())}
 fun command(cmd:String){
  try{
   if(cmd.startsWith("source:")){
    val pkg=cmd.substringAfter(":")
    if(pkg.length<=180&&pkg.matches(Regex("[a-zA-Z0-9._]*"))){selected=pkg;if(active)refresh()}
    return
   }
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
  if(!active)return
  if(reading){pending=true;return}
  reading=true
  a.lifecycleScope.launch {
   try {
    val c=HealthConnectClient.getOrCreate(a)
    val g=c.permissionController.getGrantedPermissions().intersect(perms)
    val flags=JSONObject().put("steps",steps in g).put("nutrition",food in g).put("sleep",sleep in g).put("burn",burn in g)
    if(g.isEmpty()){emit("denied",JSONObject().put("permissions",flags));return@launch}
    val days=JSONObject()
    val sources=mutableSetOf<String>()
    val stepApps=mutableSetOf<String>()
    val zone=ZoneId.systemDefault()
    val now=Instant.now()
    val today=now.atZone(zone).toLocalDate()
    val chosen=selected
    val failures=mutableSetOf<String>()
    val other=buildSet<androidx.health.connect.client.aggregate.AggregateMetric<*>>{
     if(sleep in g)add(SleepSessionRecord.SLEEP_DURATION_TOTAL)
     if(burn in g)add(TotalCaloriesBurnedRecord.ENERGY_TOTAL)
     if(food in g){add(NutritionRecord.PROTEIN_TOTAL);add(NutritionRecord.TOTAL_CARBOHYDRATE_TOTAL);add(NutritionRecord.TOTAL_FAT_TOTAL)}
    }
    for(i in 0L..6L){
     if(!active||pending)return@launch
     val day=today.minusDays(i)
     val start=day.atStartOfDay(zone).toInstant()
     val end=if(i==0L)now else day.plusDays(1).atStartOfDay(zone).toInstant()
     val range=TimeRangeFilter.between(start,end)
     val d=JSONObject()
     if(steps in g)try{
      val metric=setOf(StepsRecord.COUNT_TOTAL)
      val auto=c.aggregate(AggregateRequest(metric,range))
      stepApps.addAll(auto.dataOrigins.map{it.packageName})
      val result=if(chosen.isBlank())auto else c.aggregate(AggregateRequest(metric,range,dataOriginFilter=setOf(DataOrigin(chosen))))
      result[StepsRecord.COUNT_TOTAL]?.let{d.put("steps",it)}
      d.put("stepSources",JSONArray(result.dataOrigins.map{it.packageName}))
     }catch(e:Exception){failures.add("Pas")}
     if(food in g)try{
      var token:String?=null
      var energy=0.0
      var meals=0
      val providers=mutableSetOf<String>()
      do{
       val page=c.readRecords(ReadRecordsRequest(NutritionRecord::class,timeRangeFilter=range,pageToken=token))
       for(record in page.records){
        if(record.startTime<start||record.startTime>=end)continue
        record.energy?.let{energy+=it.inKilocalories;meals++;providers.add(record.metadata.dataOrigin.packageName)}
       }
       token=page.pageToken
      }while(token!=null&&active)
      if(meals>0)d.put("kcalIn",Math.round(energy))
      d.put("meals",meals).put("foodSources",JSONArray(providers.toList()))
      sources.addAll(providers)
     }catch(e:Exception){failures.add("Nutrition")}
     if(other.isNotEmpty())try{
      val r=c.aggregate(AggregateRequest(other,range))
      r[SleepSessionRecord.SLEEP_DURATION_TOTAL]?.let{d.put("sleep",Math.round(it.toMinutes()/6.0)/10.0)}
      r[TotalCaloriesBurnedRecord.ENERGY_TOTAL]?.let{d.put("kcalOut",Math.round(it.inKilocalories))}
      r[NutritionRecord.PROTEIN_TOTAL]?.let{d.put("protein",Math.round(it.inGrams))}
      r[NutritionRecord.TOTAL_CARBOHYDRATE_TOTAL]?.let{d.put("carbs",Math.round(it.inGrams))}
      r[NutritionRecord.TOTAL_FAT_TOTAL]?.let{d.put("fat",Math.round(it.inGrams))}
      sources.addAll(r.dataOrigins.map{it.packageName})
     }catch(e:Exception){failures.add("Sommeil, dépenses ou macros")}
     days.put(day.toString(),d)
    }
    sources.addAll(stepApps)
    if(active&&!pending)emit("ok",JSONObject().put("days",days).put("permissions",flags).put("stepApps",JSONArray(stepApps.toList())).put("selected",chosen).put("failures",JSONArray(failures.toList())).put("zone",zone.id).put("sources",JSONArray(sources.toList())).put("granted",g.size).put("updated",System.currentTimeMillis()))
   }catch(e:SecurityException){emit("denied")}catch(e:Exception){emit("error")}finally{reading=false;if(pending){pending=false;refresh()}}
  }
 }
}