package fr.repush.app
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

class Health(private val a:Main){
 private val steps=HealthPermission.getReadPermission(StepsRecord::class)
 private val sleep=HealthPermission.getReadPermission(SleepSessionRecord::class)
 private val food=HealthPermission.getReadPermission(NutritionRecord::class)
 private val burn=HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class)
 private val perms=setOf(steps,sleep,food,burn)
 private var active=false
 private var reading=false
 private var selected=""
 private var meals76=""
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
   if(cmd.startsWith("food:")){
    val pkg=cmd.substringAfter(":")
    if(pkg.length<=180&&pkg.matches(Regex("[a-zA-Z0-9._]*"))){meals76=pkg;if(active)refresh()}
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
    val foodApps=mutableSetOf<String>()
    val foodChoice=meals76
    val other=buildSet<androidx.health.connect.client.aggregate.AggregateMetric<*>>{
     if(burn in g)add(TotalCaloriesBurnedRecord.ENERGY_TOTAL)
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
      /* Health Connect ignore les applis absentes de sa liste de priorité : on garde alors la source la plus complète, sans jamais additionner deux sources. */
      if(!d.has("steps")){
       val byApp=mutableMapOf<String,Long>()
       var token:String?=null
       do{
        val page=c.readRecords(ReadRecordsRequest(StepsRecord::class,timeRangeFilter=range,pageToken=token))
        for(x in page.records)if(x.startTime>=start)byApp.merge(x.metadata.dataOrigin.packageName,x.count){a,b->a+b}
        token=page.pageToken
       }while(token!=null&&active)
       stepApps.addAll(byApp.keys)
       val best=if(chosen.isNotBlank())byApp.entries.firstOrNull{it.key==chosen} else byApp.maxByOrNull{it.value}
       if(best!=null)d.put("steps",best.value).put("stepSources",JSONArray(listOf(best.key)))
      }
     }catch(e:Exception){failures.add("Pas")}
     /* Repas : une seule appli par jour. Deux applis qui recopient le même repas ne s'additionnent jamais. */
     if(food in g)try{
      class Meal{var kcal=0.0;var p=0.0;var c=0.0;var f=0.0;var n=0;var macros=false}
      val byApp=mutableMapOf<String,Meal>()
      val seen=mutableSetOf<String>()
      var token:String?=null
      do{
       val page=c.readRecords(ReadRecordsRequest(NutritionRecord::class,timeRangeFilter=range,pageToken=token))
       for(record in page.records){
        if(record.startTime<start||record.startTime>=end||!seen.add(record.metadata.id))continue
        val m=byApp.getOrPut(record.metadata.dataOrigin.packageName){Meal()}
        record.energy?.let{m.kcal+=it.inKilocalories;m.n++}
        record.protein?.let{m.p+=it.inGrams;m.macros=true}
        record.totalCarbohydrate?.let{m.c+=it.inGrams;m.macros=true}
        record.totalFat?.let{m.f+=it.inGrams;m.macros=true}
       }
       token=page.pageToken
      }while(token!=null&&active)
      foodApps.addAll(byApp.keys)
      val app=if(foodChoice.isNotBlank())foodChoice else byApp.entries.sortedWith(compareByDescending<Map.Entry<String,Meal>>{it.value.n}.thenByDescending{it.value.kcal}).firstOrNull()?.key
      byApp[app]?.let{m->
       if(m.n>0)d.put("kcalIn",Math.round(m.kcal))
       if(m.macros)d.put("protein",Math.round(m.p)).put("carbs",Math.round(m.c)).put("fat",Math.round(m.f))
       d.put("foodSources",JSONArray(listOf(app)))
      }
      d.put("meals",byApp[app]?.n?:0)
      sources.addAll(byApp.keys)
     }catch(e:Exception){failures.add("Nutrition")}
     /* Nuit : de la veille 18 h au jour même 18 h, rattachée au jour du réveil. */
     if(sleep in g)try{
      val from=day.minusDays(1).atTime(18,0).atZone(zone).toInstant()
      val to=minOf(now,day.atTime(18,0).atZone(zone).toInstant())
      if(to>from){
       val r=c.aggregate(AggregateRequest(setOf(SleepSessionRecord.SLEEP_DURATION_TOTAL),TimeRangeFilter.between(from,to)))
       r[SleepSessionRecord.SLEEP_DURATION_TOTAL]?.let{if(it.toMinutes()>0)d.put("sleep",Math.round(it.toMinutes()/6.0)/10.0)}
       sources.addAll(r.dataOrigins.map{it.packageName})
       if(!d.has("sleep")){
        /* Même règle pour la nuit : une seule source, périodes d'éveil retirées. */
        val byApp=mutableMapOf<String,Long>()
        var token:String?=null
        do{
         val page=c.readRecords(ReadRecordsRequest(SleepSessionRecord::class,timeRangeFilter=TimeRangeFilter.between(from,to),pageToken=token))
         for(x in page.records){
          val a=maxOf(x.startTime,from);val b=minOf(x.endTime,to)
          if(b<=a)continue
          val awake=x.stages.filter{it.stage==SleepSessionRecord.STAGE_TYPE_AWAKE||it.stage==SleepSessionRecord.STAGE_TYPE_AWAKE_IN_BED||it.stage==SleepSessionRecord.STAGE_TYPE_OUT_OF_BED}
           .sumOf{maxOf(0L,minOf(it.endTime,b).epochSecond-maxOf(it.startTime,a).epochSecond)}
          byApp.merge(x.metadata.dataOrigin.packageName,b.epochSecond-a.epochSecond-awake){m,n->m+n}
         }
         token=page.pageToken
        }while(token!=null&&active)
        byApp.maxByOrNull{it.value}?.let{if(it.value>=60){d.put("sleep",Math.round(it.value/360.0)/10.0);sources.add(it.key)}}
       }
      }
     }catch(e:Exception){failures.add("Sommeil")}
     if(other.isNotEmpty())try{
      val r=c.aggregate(AggregateRequest(other,range))
      r[TotalCaloriesBurnedRecord.ENERGY_TOTAL]?.let{d.put("kcalOut",Math.round(it.inKilocalories))}
      sources.addAll(r.dataOrigins.map{it.packageName})
     }catch(e:Exception){failures.add("Calories dépensées")}
     days.put(day.toString(),d)
    }
    sources.addAll(stepApps)
    if(active&&!pending)emit("ok",JSONObject().put("days",days).put("permissions",flags).put("stepApps",JSONArray(stepApps.toList())).put("selected",chosen).put("foodApps",JSONArray(foodApps.toList())).put("foodSelected",foodChoice).put("failures",JSONArray(failures.toList())).put("zone",zone.id).put("sources",JSONArray(sources.toList())).put("granted",g.size).put("updated",System.currentTimeMillis()))
   }catch(e:SecurityException){emit("denied")}catch(e:Exception){emit("error")}finally{reading=false;if(pending){pending=false;refresh()}}
  }
 }
}
