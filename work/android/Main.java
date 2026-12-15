package app.onda.localmusic;
import android.app.Activity;
import android.content.*;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
public class Main extends Activity {
 PermissionRequest pending;
 void allowMic(PermissionRequest req){
  if(!isFinishing()&&HOME.equals(web.getUrl())&&web.hasWindowFocus())req.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
  else req.deny();
 }
 public void onRequestPermissionsResult(int code,String[] names,int[] results){
  super.onRequestPermissionsResult(code,names,results);
  if(code!=9||pending==null)return;
  PermissionRequest req=pending;pending=null;
  if(results.length>0&&results[0]==0&&HOME.equals(web.getUrl()))req.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
  else req.deny();
 }
 WebView web; ValueCallback<Uri[]> picker;
 static final String HOME="https://appassets.androidplatform.net/Onda.html";
 public void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);
  web.setOnApplyWindowInsetsListener((v,in)->{v.setPadding(in.getSystemWindowInsetLeft(),in.getSystemWindowInsetTop(),in.getSystemWindowInsetRight(),in.getSystemWindowInsetBottom());return in;});
  setContentView(web);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMediaPlaybackRequiresUserGesture(false);
  web.setWebViewClient(new WebViewClient(){
   public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r){
    if(HOME.equals(r.getUrl().toString()))try{return new WebResourceResponse("text/html","UTF-8",getAssets().open("Onda.html"));}catch(IOException e){}
    return null;
   }
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
    Uri u=r.getUrl();if(r.isForMainFrame()&&"https".equals(u.getScheme())&&!HOME.equals(u.toString()))try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){msg("No se pudo abrir el enlace");}
    return true;
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public void onPermissionRequest(PermissionRequest req){
    if(pending!=null||!HOME.equals(web.getUrl())||!"https://appassets.androidplatform.net".equals(req.getOrigin().toString().replaceAll("/$",""))||!java.util.Arrays.asList(req.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)){req.deny();return;}
    if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==0)allowMic(req);
    else{pending=req;requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},9);}
   }
   public void onPermissionRequestCanceled(PermissionRequest req){if(req==pending)pending=null;}
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(picker!=null)picker.onReceiveValue(null);picker=cb;
    boolean multi=p.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(multi?"audio/*":"*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,multi),1);}
    catch(Exception e){cb.onReceiveValue(null);picker=null;}return true;
   }
  });
  web.addJavascriptInterface(new Export(),"OndaExport");web.loadUrl(HOME);
 }
 void msg(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
 File tmp; FileOutputStream stream; boolean saving;
 public class Export{
  @JavascriptInterface public void identify(){
   runOnUiThread(()->{
    if(!HOME.equals(web.getUrl()))return;
    try{startActivity(new Intent("com.google.android.googlequicksearchbox.MUSIC_SEARCH").setPackage("com.google.android.googlequicksearchbox"));}
    catch(Exception e){
     try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://www.shazam.com/")));}
     catch(Exception ignored){msg("Abre Google y pulsa el micrófono y Buscar canción.");}
    }
   });
  }
  @JavascriptInterface public void shareApp(){
   runOnUiThread(()->{
    if(!HOME.equals(web.getUrl()))return;
    Intent send=new Intent(Intent.ACTION_SEND).setType(Installer.TYPE);
    send.putExtra(Intent.EXTRA_STREAM,Installer.URI);
    send.setClipData(ClipData.newRawUri("ONDA.apk",Installer.URI));
    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    try{startActivity(Intent.createChooser(send,"Compartir ONDA para Android"));}
    catch(Exception e){msg("No hay una aplicación compatible para enviar el APK.");}
   });
  }
  @JavascriptInterface public synchronized boolean begin(){
   if(saving||stream!=null)return false;
   try{tmp=new File(getCacheDir(),"export.tmp");stream=new FileOutputStream(tmp);return true;}catch(Exception e){return false;}
  }
  @JavascriptInterface public synchronized boolean append(String data){
   try{stream.write(android.util.Base64.decode(data,0));return true;}catch(Exception e){return false;}
  }
  @JavascriptInterface public synchronized void finish(boolean zip){
   try{stream.close();stream=null;saving=true;runOnUiThread(()->{
    try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(zip?"application/zip":"text/plain").putExtra(Intent.EXTRA_TITLE,zip?"Onda.zip":"Onda.txt"),2);}
    catch(Exception e){saving=false;msg("No se pudo guardar");}
   });}catch(Exception e){stream=null;}
  }
 }
 protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  if(code==1&&picker!=null){
   Uri[] uris=null;
   if(result==RESULT_OK&&data!=null){
    ClipData c=data.getClipData();uris=new Uri[c==null?1:c.getItemCount()];
    for(int i=0;i<uris.length;i++){Uri u=c==null?data.getData():c.getItemAt(i).getUri();if(u==null||!"content".equals(u.getScheme())){uris=null;break;}uris[i]=u;}
   }
   picker.onReceiveValue(uris);picker=null;
  }
  if(code==2&&tmp!=null){
   if(result!=RESULT_OK||data==null){tmp.delete();saving=false;return;}
   new Thread(()->{
    try(InputStream in=new FileInputStream(tmp);OutputStream out=getContentResolver().openOutputStream(data.getData())){
     byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)out.write(b,0,n);
     runOnUiThread(()->msg("Archivo guardado"));
    }catch(Exception e){runOnUiThread(()->msg("No se pudo guardar"));}finally{tmp.delete();saving=false;}
   }).start();
  }
 }
 public void onBackPressed(){web.evaluateJavascript("box.open?box.close():page!==-1?go(-1):false",r->{if("false".equals(r))moveTaskToBack(true);});}
}
