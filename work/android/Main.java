package app.onda.localmusic;
import android.app.Activity;
import android.content.*;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
public class Main extends Activity {
 private Updates updates;
 private static final int MIC_PERMISSION=9;
 private static final String GOOGLE="com.google.android.googlequicksearchbox";
 private PermissionRequest pending;
 private boolean requestingMic, foreground;
 private boolean trustedRequest(PermissionRequest request){
  Uri origin=request.getOrigin();
  return HOME.equals(web.getUrl()) && "https".equals(origin.getScheme())
    && "appassets.androidplatform.net".equals(origin.getHost())
    && (origin.getPort()==-1||origin.getPort()==443)
    && java.util.Arrays.asList(request.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE);
 }
 private void finishMicRequest(){
  // Android may return the permission result while the system dialog still has focus.
  if(pending==null||requestingMic||!foreground)return;
  PermissionRequest req=pending; pending=null;
  if(!isFinishing()&&!isDestroyed()&&trustedRequest(req)
      &&checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==android.content.pm.PackageManager.PERMISSION_GRANTED){
   req.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
  }else req.deny();
 }
 @Override protected void onResume(){
  super.onResume(); foreground=true;
  finishMicRequest();
 }
 @Override protected void onPause(){
  foreground=false; super.onPause();
 }
 @Override protected void onStop(){
  if(pending!=null&&!requestingMic){pending.deny();pending=null;}
  super.onStop();
 }
 @Override protected void onDestroy(){
  if(pending!=null){pending.deny();pending=null;}
  super.onDestroy();
 }
 @Override public void onRequestPermissionsResult(int code,String[] names,int[] results){
  super.onRequestPermissionsResult(code,names,results);
  if(code!=MIC_PERMISSION)return;
  requestingMic=false;
  if(pending==null)return;
  if(results.length!=1||results[0]!=android.content.pm.PackageManager.PERMISSION_GRANTED){
   pending.deny();pending=null;
  }else finishMicRequest();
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
   @Override public void onPermissionRequest(PermissionRequest req){
    if(pending!=null||requestingMic||!foreground||!trustedRequest(req)){req.deny();return;}
    pending=req;
    if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==android.content.pm.PackageManager.PERMISSION_GRANTED){
     finishMicRequest();
    }else{
     requestingMic=true;
     try{requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},MIC_PERMISSION);}
     catch(RuntimeException error){requestingMic=false;pending=null;req.deny();}
    }
   }
   public void onPermissionRequestCanceled(PermissionRequest req){if(req==pending)pending=null;}
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(picker!=null)picker.onReceiveValue(null);picker=cb;
    boolean multi=p.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(multi?"audio/*":"*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,multi),1);}
    catch(Exception e){cb.onReceiveValue(null);picker=null;}return true;
   }
  });
  updates=new Updates(this);web.addJavascriptInterface(updates,"OndaUpdates");web.addJavascriptInterface(new Export(),"OndaExport");web.loadUrl(HOME);
 }
 void msg(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
 File tmp; FileOutputStream stream; boolean saving;
 private boolean launch(Intent intent){
  try{startActivity(intent);return true;}
  catch(ActivityNotFoundException | SecurityException missing){return false;}
 }
 private boolean launchApp(String packageName){
  Intent intent=getPackageManager().getLaunchIntentForPackage(packageName);
  return intent!=null&&launch(intent);
 }
 boolean trustedScreen(){
  return foreground&&!isFinishing()&&!isDestroyed()&&HOME.equals(web.getUrl());
 }
 private void openGoogleSearch(){
  // The direct recognition intent is not available on every Google app version.
  if(launchApp(GOOGLE)){
   msg("En Google toca el micrófono y luego Buscar canción.");
   return;
  }
  new android.app.AlertDialog.Builder(this)
   .setTitle("Google no está disponible")
   .setMessage("Puedes abrir Shazam para identificar la canción. El servicio gestiona el micrófono y muestra los resultados.")
   .setPositiveButton("Abrir Shazam",(dialog,which)->{
    if(!launchApp("com.shazam.android")&&!launch(new Intent(Intent.ACTION_VIEW,Uri.parse("https://www.shazam.com/"))))
      msg("No se pudo abrir Shazam. Comprueba que tengas un navegador instalado.");
   })
   .setNegativeButton("Cancelar",null).show();
 }
 public class Export{
  @JavascriptInterface public void identify(){
   runOnUiThread(()->{
    if(!trustedScreen())return;
    Intent direct=new Intent(GOOGLE+".MUSIC_SEARCH").setPackage(GOOGLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    if(!launch(direct))openGoogleSearch();
   });
  }
  @JavascriptInterface public void openGoogle(){
   runOnUiThread(()->{if(trustedScreen())openGoogleSearch();});
  }
  @JavascriptInterface public void shazam(){
   runOnUiThread(()->{
    if(trustedScreen()&&!launchApp("com.shazam.android")&&!launch(new Intent(Intent.ACTION_VIEW,Uri.parse("https://www.shazam.com/"))))
     msg("Abre Shazam desde tu teléfono.");
   });
  }
  @JavascriptInterface public void micSettings(){
   runOnUiThread(()->{
    if(!trustedScreen())return;
    Intent settings=new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
         Uri.fromParts("package",getPackageName(),null));
    if(!launch(settings))msg("En Ajustes abre Aplicaciones, ONDA, Permisos y Micrófono.");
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
  if(code==14){updates.result(result,data);return;}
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
