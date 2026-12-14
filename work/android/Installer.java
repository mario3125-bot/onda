package app.onda.localmusic;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;
public final class Installer extends ContentProvider {
 static final Uri URI=Uri.parse("content://app.onda.localmusic.installer/ONDA.apk");
 static final String TYPE="application/vnd.android.package-archive";
 public boolean onCreate(){return true;}
 private File apk(Uri uri){
  if(!URI.equals(uri))throw new IllegalArgumentException();
  return new File(getContext().getApplicationInfo().sourceDir);
 }
 public String getType(Uri u){return URI.equals(u)?TYPE:null;}
 public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{
  if(!"r".equals(mode))throw new FileNotFoundException();
  return ParcelFileDescriptor.open(apk(u),ParcelFileDescriptor.MODE_READ_ONLY);
 }
 public Cursor query(Uri u,String[] projection,String s,String[] args,String order){
  File file=apk(u);
  if(projection==null)projection=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
  MatrixCursor c=new MatrixCursor(projection);MatrixCursor.RowBuilder r=c.newRow();
  for(String key:projection){
   if(OpenableColumns.DISPLAY_NAME.equals(key))r.add("ONDA.apk");
   else if(OpenableColumns.SIZE.equals(key))r.add(file.length());
   else r.add(null);
  }
  return c;
 }
 public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
 public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
 public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
}
