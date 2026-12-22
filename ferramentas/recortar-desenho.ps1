# Tira o fundo de papel de uma ilustracao e guarda so o desenho, em PNG transparente,
# impresso na cor de vinho dos titulos do livro (#6b2226).
# Uso: powershell -ExecutionPolicy Bypass -File ferramentas\recortar-desenho.ps1 -Entrada foto.webp -Saida imagens\prato.png
param([Parameter(Mandatory)][string]$Entrada, [Parameter(Mandatory)][string]$Saida, [int]$Largura = 960)
Add-Type -AssemblyName PresentationCore, WindowsBase
Add-Type -TypeDefinition @'
using System;
public static class Recorte {
  static float[] Soma(float[] a,int w,int h,int r){ var s=new double[(w+1)*(h+1)]; for(int y=0;y<h;y++){double l=0;for(int x=0;x<w;x++){l+=a[y*w+x];s[(y+1)*(w+1)+x+1]=s[y*(w+1)+x+1]+l;}} var o=new float[w*h];
    for(int y=0;y<h;y++)for(int x=0;x<w;x++){int x0=Math.Max(0,x-r),x1=Math.Min(w,x+r+1),y0=Math.Max(0,y-r),y1=Math.Min(h,y+r+1);o[y*w+x]=(float)(s[y1*(w+1)+x1]-s[y0*(w+1)+x1]-s[y1*(w+1)+x0]+s[y0*(w+1)+x0]);}return o;}
  // Divide cada ponto pela cor do papel ao redor; o que sobra e tinta.
  public static int[] Limpar(byte[] p,int w,int h){
    int n=w*h, r=w/14; var L=new float[n]; var um=new float[n]; for(int i=0;i<n;i++){L[i]=.114f*p[i*4]+.587f*p[i*4+1]+.299f*p[i*4+2];um[i]=1;}
    var c=Soma(um,w,h,r); var m=Soma(L,w,h,r); var B=new float[n]; for(int i=0;i<n;i++) B[i]=L[i]>=m[i]/c[i]?1:0; var sb=Soma(B,w,h,r);
    var bg=new float[3][]; for(int k=0;k<3;k++){var A=new float[n];for(int i=0;i<n;i++)A[i]=p[i*4+k]*B[i];bg[k]=Soma(A,w,h,r);}
    var F=new float[n]; var q=new double[3];
    for(int i=0;i<n;i++){ for(int k=0;k<3;k++){q[k]=Math.Min(1,p[i*4+k]/Math.Max(1,bg[k][i]/Math.Max(1,sb[i])));}
      double q0=1-q[2], a=1-(.114*q[0]+.587*q[1]+.299*q[2]); double t=Math.Max(0,Math.Min(1,(a-.09)/.22)); double f=Math.Min(1,a*1.6)*t*t*(3-2*t);
      bool tinta=f>.004; p[i*4]=(byte)(tinta?38:0); p[i*4+1]=(byte)(tinta?34:0); p[i*4+2]=(byte)(tinta?107:0); F[i]=q0>.35?1:0; p[i*4+3]=(byte)(255*f); }
    // Manchas amareladas do papel ficam de fora: so vale o que esta perto de tinta escura.
    var d=Soma(F,w,h,w/110); int e=(int)(w*.01); int ax=w,ay=h,bx=0,by=0;
    for(int y=0;y<h;y++)for(int x=0;x<w;x++) if(d[y*w+x]>w/18.0){ax=Math.Min(ax,x);bx=Math.Max(bx,x);ay=Math.Min(ay,y);by=Math.Max(by,y);}
    ax=Math.Max(0,ax-e);ay=Math.Max(0,ay-e);bx=Math.Min(w-1,bx+e);by=Math.Min(h-1,by+e);
    var perto=Soma(F,w,h,w/45); for(int i=0;i<n;i++){double z=Math.Min(1,perto[i]/(w/28.0)); if(z<1)p[i*4+3]=(byte)(p[i*4+3]*z*z);}
    return new int[]{ax,ay,bx-ax+1,by-ay+1}; }
}
'@
$ent = (Resolve-Path $Entrada).Path
$sai = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Saida)
$fs = [IO.File]::OpenRead($ent)
$q = [Windows.Media.Imaging.BitmapDecoder]::Create($fs, 'PreservePixelFormat', 'OnLoad').Frames[0]; $fs.Close()
$q = New-Object Windows.Media.Imaging.FormatConvertedBitmap $q, ([Windows.Media.PixelFormats]::Bgra32), $null, 0
$w = $q.PixelWidth; $h = $q.PixelHeight; $p = New-Object byte[] ($w * $h * 4); $q.CopyPixels($p, $w * 4, 0)
$r = [Recorte]::Limpar($p, $w, $h)
$b = [Windows.Media.Imaging.BitmapSource]::Create($w, $h, 96, 96, [Windows.Media.PixelFormats]::Bgra32, $null, $p, $w * 4)
$b = New-Object Windows.Media.Imaging.CroppedBitmap $b, (New-Object Windows.Int32Rect $r[0], $r[1], $r[2], $r[3])
$k = [Math]::Min(1.0, $Largura / $r[2])
$b = New-Object Windows.Media.Imaging.TransformedBitmap $b, (New-Object Windows.Media.ScaleTransform $k, $k)
$enc = New-Object Windows.Media.Imaging.PngBitmapEncoder; $enc.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($b))
$fs = [IO.File]::Create($sai); $enc.Save($fs); $fs.Close()
"$w x $h -> $($b.PixelWidth) x $($b.PixelHeight), $([int]((Get-Item $sai).Length/1KB)) KB"
