package app.onda.localmusic;
import android.content.pm.*;
import android.content.*;
import android.webkit.JavascriptInterface;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import org.json.JSONObject;

public final class Updates {
 static final String BASE="https://onda-musica-android.free-sole-8379.chatgpt.site/";
 private final Main app;
 private final File apk;
 private volatile boolean busy;
 private volatile int offered;
 private volatile String digest;
 Updates(Main main){app=main;apk=new File(app.getCacheDir(),"ONDA-update.apk");}
 private void status(String type,String message){
  app.runOnUiThread(()->{
   if(!app.isDestroyed()&&Main.HOME.equals(app.web.getUrl()))
    app.web.evaluateJavascript("window.ondaUpdate&&ondaUpdate("+JSONObject.quote(type)+","+JSONObject.quote(message)+")",null);
  });
 }
 private void read(String path,OutputStream out,int maximum)throws Exception{
  HttpURLConnection c=(HttpURLConnection)new URL(BASE+path).openConnection();
  c.setConnectTimeout(10000);c.setReadTimeout(20000);c.setUseCaches(false);c.setInstanceFollowRedirects(false);
  try{
   if(c.getResponseCode()!=200)throw new IOException();
   try(InputStream in=c.getInputStream()){
    byte[] buf=new byte[16384];int n,total=0;
    while((n=in.read(buf))!=-1){total+=n;if(total>maximum)throw new IOException();out.write(buf,0,n);}
   }
  }finally{c.disconnect();}
 }
 @JavascriptInterface public synchronized void check(){
  if(busy)return;busy=true;
  new Thread(()->{
   try{
    ByteArrayOutputStream data=new ByteArrayOutputStream();
    read("version.json",data,32768);
    JSONObject info=new JSONObject(data.toString("UTF-8"));
    int code=info.getInt("code");
    String hash=info.getString("sha256");
    if(!hash.matches("[0-9a-f]{64}")||code<1)throw new IOException();
    int current=app.getPackageManager().getPackageInfo(app.getPackageName(),0).versionCode;
    offered=code>current?code:0;digest=hash;
    status(offered>0?"available":"current",info.toString());
   }catch(Exception e){status("error","No se pudo comprobar la versión. Revisa tu conexión.");}
   finally{busy=false;}
  }).start();
 }
 @JavascriptInterface public synchronized void download(){
  if(busy||offered==0)return;busy=true;
  new Thread(()->{
   try{
    MessageDigest hash=MessageDigest.getInstance("SHA-256");
    try(OutputStream out=new java.security.DigestOutputStream(new FileOutputStream(apk),hash)){read("ONDA.apk",out,128*1024*1024);}
    StringBuilder actual=new StringBuilder();
    for(byte b:hash.digest())actual.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
    PackageManager pm=app.getPackageManager();
    PackageInfo local=pm.getPackageInfo(app.getPackageName(),PackageManager.GET_SIGNATURES);
    PackageInfo next=pm.getPackageArchiveInfo(apk.getPath(),PackageManager.GET_SIGNATURES);
    if(!digest.equals(actual.toString())||next==null||!local.packageName.equals(next.packageName)||
       next.versionCode!=offered||next.versionCode<=local.versionCode||next.signatures==null||
       next.signatures.length==0||!java.util.Arrays.equals(local.signatures,next.signatures))throw new SecurityException();
    app.runOnUiThread(()->{
     try{
      if(!app.trustedScreen())throw new SecurityException();
      app.startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
       .setType(Installer.TYPE).putExtra(Intent.EXTRA_TITLE,"ONDA-"+offered+".apk"),14);
     }catch(Exception e){fail();}
    });
   }catch(Exception e){fail();}
  }).start();
 }
 private void fail(){apk.delete();busy=false;status("error","No se pudo descargar, verificar o guardar el APK. Tu copia se conserva. Inténtalo de nuevo.");}
 void result(int code,Intent data){
  if(code!=Main.RESULT_OK||data==null){apk.delete();busy=false;status("error","Descarga cancelada. Se conserva tu respaldo.");return;}
  new Thread(()->{
   try{
    try(InputStream in=new FileInputStream(apk);OutputStream out=app.getContentResolver().openOutputStream(data.getData())){
     byte[] b=new byte[32768];int n;while((n=in.read(b))!=-1)out.write(b,0,n);
    }
    apk.delete();busy=false;status("saved","Abre el APK guardado en Mis archivos y toca Actualizar. Conserva la aplicación instalada.");
   }catch(Exception e){fail();}
  }).start();
 }
}
