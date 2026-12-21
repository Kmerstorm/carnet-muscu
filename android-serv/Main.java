package fr.repush.serv;
import android.app.*;
import android.content.*;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
import java.io.OutputStream;
public class Main extends Activity {
 static final String HOME="https://kmerstorm.github.io/carnet-muscu/repush-serv/";
 WebView page;
 ValueCallback<Uri[]> picker;
 byte[] pending;
 boolean inside(String url){return url!=null && url.startsWith(HOME)&&!url.contains("/../");}
 public void onCreate(Bundle b){
  super.onCreate(b);
  page=new WebView(this);
  setContentView(page);
  if(android.os.Build.VERSION.SDK_INT>=35)page.setOnApplyWindowInsetsListener(new android.view.View.OnApplyWindowInsetsListener(){public android.view.WindowInsets onApplyWindowInsets(android.view.View v, android.view.WindowInsets i){v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;}});
  WebSettings s=page.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setUserAgentString(s.getUserAgentString()+" RepushAndroid75");
  page.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
    if(!r.isForMainFrame()||inside(r.getUrl().toString()))return false;
    if(r.hasGesture()&&"https".equals(r.getUrl().getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));}catch(Exception ignored){}
    return true;
   }
  });
  page.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(!inside(w.getUrl()))return false;
    if(picker!=null)picker.onReceiveValue(null);picker=cb;
    try{startActivityForResult(p.createIntent(),1);}catch(Exception e){picker=null;cb.onReceiveValue(null);}return true;
   }
   public boolean onJsPrompt(WebView w,String url,String msg,String value,JsPromptResult result){
    if(!inside(url)||!inside(w.getUrl())||!"repush.save75".equals(msg))return false;
    try{
     if(pending!=null||value.length()>9000000)throw new Exception();
     boolean pdf=value.startsWith("pdf:");
     pending=android.util.Base64.decode(value.substring(4),android.util.Base64.DEFAULT);
     startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(pdf?"application/pdf":"application/json").putExtra(Intent.EXTRA_TITLE,pdf?"REPUSH-Nutrition.pdf":"REPUSH-carnet.json"),2);
     result.confirm("ok");
    }catch(Exception e){pending=null;result.cancel();}
    return true;
   }
  });
  page.loadUrl(HOME);
 }
 protected void onActivityResult(int n,int code,Intent data){
  super.onActivityResult(n,code,data);
  if(n==1&&picker!=null){picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(code,data));picker=null;}
  if(n==2&&pending!=null){
   if(code==RESULT_OK&&data!=null)try(OutputStream out=getContentResolver().openOutputStream(data.getData())){out.write(pending);}catch(Exception e){Toast.makeText(this,"Échec de l’enregistrement",Toast.LENGTH_LONG).show();}
   pending=null;
  }
 }
 public void onBackPressed(){if(page.canGoBack())page.goBack();else super.onBackPressed();}
}