# Abre o livro neste computador: http://localhost:4173
# Serve apenas para ver o site antes de publicar. A Vercel nao usa este arquivo.
param([int]$Porta = 4173)
$raiz = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\') + '\'
$tipos = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.json'='application/json; charset=utf-8'; '.svg'='image/svg+xml'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.png'='image/png'; '.webp'='image/webp' }
$s = New-Object Net.HttpListener
$s.Prefixes.Add("http://localhost:$Porta/")
$s.Start()
Write-Host "Livro aberto em http://localhost:$Porta  (Ctrl+C para encerrar)"
try {
  while ($s.IsListening) {
    $c = $s.GetContext()
    try {
      $p = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
      if (-not $p) { $p = 'index.html' }
      $arq = [IO.Path]::GetFullPath((Join-Path $raiz $p))
      if ($arq.StartsWith($raiz) -and [IO.File]::Exists($arq)) {
        $b = [IO.File]::ReadAllBytes($arq)
        $t = $tipos[[IO.Path]::GetExtension($arq).ToLower()]
        if ($t) { $c.Response.ContentType = $t }
        $c.Response.Headers.Add('Cache-Control', 'no-cache')
        $c.Response.OutputStream.Write($b, 0, $b.Length)
      } else { $c.Response.StatusCode = 404 }
    } catch { Write-Host $_ } finally { try { $c.Response.Close() } catch {} }
  }
} finally { $s.Stop() }
