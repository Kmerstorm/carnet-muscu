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

class Health(private val a:Screen){
 private val steps=HealthPermission.getReadPermission(StepsRecord::class)
 private val sleep=HealthPermission.getReadPermission(SleepSessionRecord::class)
 private val food=HealthPermission.getReadPermission(NutritionRecord::class)
 private val burn=HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class)
 private val weight=HealthPermission.getReadPermission(WeightRecord::class)
 private val sport=HealthPermission.getReadPermission(ExerciseSessionRecord::class)
 private val write=HealthPermission.getWritePermission(ExerciseSessionRecord::class)
 private val perms=setOf(steps,sleep,food,burn,weight,sport,write)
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
    val flags=JSONObject().put("steps",steps in g).put("nutrition",food in g).put("sleep",sleep in g).put("burn",burn in g).put("weight",weight in g).put("sport",sport in g).put("write",write in g)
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
       /* Un total refusé ou vide n'empêche pas la lecture directe des nuits, juste après. */
       try{
        val r=c.aggregate(AggregateRequest(setOf(SleepSessionRecord.SLEEP_DURATION_TOTAL),TimeRangeFilter.between(from,to)))
        r[SleepSessionRecord.SLEEP_DURATION_TOTAL]?.let{if(it.toMinutes()>0)d.put("sleep",Math.round(it.toMinutes()/6.0)/10.0)}
        sources.addAll(r.dataOrigins.map{it.packageName})
       }catch(e:SecurityException){throw e}catch(e:Exception){}
       if(!d.has("sleep")){
        /* Même règle pour la nuit : une seule source, périodes d'éveil retirées. */
        val byApp=mutableMapOf<String,Long>()
        val until=mutableMapOf<String,Instant>()
        var token:String?=null
        do{
         val page=c.readRecords(ReadRecordsRequest(SleepSessionRecord::class,timeRangeFilter=TimeRangeFilter.between(from,to),pageToken=token))
         for(x in page.records){
          /* La même nuit envoyée deux fois par une appli ne compte qu'une fois. */
          val app=x.metadata.dataOrigin.packageName
          val a=maxOf(x.startTime,from,until[app]?:from);val b=minOf(x.endTime,to)
          if(b<=a)continue
          until[app]=b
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
    /* Dernier envoi de chaque appli : dit d'où vient un retard sans rien deviner. */
    val seenApps=mutableMapOf<String,Long>()
    val kinds=mutableMapOf<String,MutableSet<String>>()
    val weekAgo=today.minusDays(6).atStartOfDay(zone).toInstant()
    suspend fun <T:Record> latest(type:kotlin.reflect.KClass<T>,name:String,from:Instant=weekAgo):List<T> = try{
     val list=c.readRecords(ReadRecordsRequest(type,timeRangeFilter=TimeRangeFilter.between(from,now),ascendingOrder=false,pageSize=500)).records
     for(x in list){val pkg=x.metadata.dataOrigin.packageName;if(pkg==a.packageName)continue
      seenApps.merge(pkg,x.metadata.lastModifiedTime.toEpochMilli()){m,n->maxOf(m,n)};kinds.getOrPut(pkg){mutableSetOf()}.add(name)}
     list
    }catch(e:Exception){failures.add(name);emptyList()}
    if(steps in g)latest(StepsRecord::class,"Pas")
    if(sleep in g)latest(SleepSessionRecord::class,"Sommeil")
    if(food in g)latest(NutritionRecord::class,"Repas")
    if(burn in g)latest(TotalCaloriesBurnedRecord::class,"Calories dépensées")
    val weights=JSONArray()
    if(weight in g)for(x in latest(WeightRecord::class,"Poids",today.minusDays(29).atStartOfDay(zone).toInstant()))
     if(x.metadata.dataOrigin.packageName!=a.packageName&&weights.length()<60)weights.put(JSONObject().put("t",x.time.toEpochMilli()).put("kg",Math.round(x.weight.inKilograms*10)/10.0).put("app",x.metadata.dataOrigin.packageName))
    val sports=JSONArray()
    if(sport in g)for(x in latest(ExerciseSessionRecord::class,"Activités"))
     if(x.metadata.dataOrigin.packageName!=a.packageName&&sports.length()<40)sports.put(JSONObject().put("t",x.startTime.toEpochMilli()).put("end",x.endTime.toEpochMilli()).put("kind",sportName(x.exerciseType)).put("title",(x.title?:"").take(60)).put("app",x.metadata.dataOrigin.packageName))
    val apps=JSONObject()
    for((k,v) in seenApps)apps.put(k,JSONObject().put("last",v).put("kinds",JSONArray(kinds[k]?.toList()?:listOf<String>())))
    if(active&&!pending)emit("ok",JSONObject().put("days",days).put("apps",apps).put("weights",weights).put("sports",sports).put("permissions",flags).put("stepApps",JSONArray(stepApps.toList())).put("selected",chosen).put("foodApps",JSONArray(foodApps.toList())).put("foodSelected",foodChoice).put("failures",JSONArray(failures.toList())).put("zone",zone.id).put("sources",JSONArray(sources.toList())).put("granted",g.size).put("updated",System.currentTimeMillis()))
   }catch(e:SecurityException){emit("denied")}catch(e:Exception){emit("error")}finally{reading=false;if(pending){pending=false;refresh()}}
  }
 }
 /* Séances REPUSH écrites dans Health Connect, uniquement avec l'accord d'écriture. Le même identifiant remplace, jamais de doublon. */
 fun workouts(list:JSONArray){
  if(HealthConnectClient.getSdkStatus(a)!=HealthConnectClient.SDK_AVAILABLE)return
  a.lifecycleScope.launch{
   val sent=JSONArray();var state="ok"
   try{
    val c=HealthConnectClient.getOrCreate(a)
    if(write !in c.permissionController.getGrantedPermissions())state="denied"
    else{
     val zone=ZoneId.systemDefault();val now=Instant.now()
     val records=mutableListOf<ExerciseSessionRecord>()
     for(i in 0 until minOf(list.length(),50)){
      val w=list.getJSONObject(i);val from=Instant.ofEpochMilli(w.getLong("start"));val to=minOf(Instant.ofEpochMilli(w.getLong("end")),now)
      if(!to.isAfter(from))continue
      records.add(ExerciseSessionRecord(startTime=from,startZoneOffset=zone.rules.getOffset(from),endTime=to,endZoneOffset=zone.rules.getOffset(to),
       metadata=androidx.health.connect.client.records.metadata.Metadata.manualEntry(clientRecordId="repush-"+w.getString("id").take(80),clientRecordVersion=w.optLong("v",1)),
       exerciseType=ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING,title=w.optString("name").take(80),notes=w.optString("notes").take(400)))
      sent.put(w.getString("id"))
     }
     if(records.isNotEmpty())c.insertRecords(records)
    }
   }catch(e:Exception){state="error"}
   a.tellPage("workouts",JSONObject().put("state",state).put("ids",if(state=="ok")sent else JSONArray()).toString())
  }
 }
 fun forget(id:String){
  if(HealthConnectClient.getSdkStatus(a)!=HealthConnectClient.SDK_AVAILABLE)return
  a.lifecycleScope.launch{try{HealthConnectClient.getOrCreate(a).deleteRecords(ExerciseSessionRecord::class,emptyList(),listOf("repush-"+id.take(80)))}catch(_:Exception){}}
 }
 private fun sportName(t:Int)=when(t){
  ExerciseSessionRecord.EXERCISE_TYPE_RUNNING->"Course à pied"
  ExerciseSessionRecord.EXERCISE_TYPE_RUNNING_TREADMILL->"Tapis de course"
  ExerciseSessionRecord.EXERCISE_TYPE_WALKING->"Marche"
  ExerciseSessionRecord.EXERCISE_TYPE_HIKING->"Randonnée"
  ExerciseSessionRecord.EXERCISE_TYPE_BIKING->"Vélo"
  ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY->"Vélo d’intérieur"
  ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_POOL,ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_OPEN_WATER->"Natation"
  ExerciseSessionRecord.EXERCISE_TYPE_ROWING_MACHINE->"Rameur"
  ExerciseSessionRecord.EXERCISE_TYPE_ELLIPTICAL->"Elliptique"
  ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING,ExerciseSessionRecord.EXERCISE_TYPE_WEIGHTLIFTING->"Musculation"
  ExerciseSessionRecord.EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING->"HIIT"
  ExerciseSessionRecord.EXERCISE_TYPE_YOGA->"Yoga"
  ExerciseSessionRecord.EXERCISE_TYPE_PILATES->"Pilates"
  ExerciseSessionRecord.EXERCISE_TYPE_BOXING->"Boxe"
  ExerciseSessionRecord.EXERCISE_TYPE_SOCCER->"Football"
  ExerciseSessionRecord.EXERCISE_TYPE_BASKETBALL->"Basket"
  ExerciseSessionRecord.EXERCISE_TYPE_TENNIS->"Tennis"
  else->"Activité"
 }
}
