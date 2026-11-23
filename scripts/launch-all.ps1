# GrinDroid.ai one-click launcher: starts all local services and opens the site.
$ErrorActionPreference = "Continue"
$Root = "C:\Users\joshl\remakes\selira-ai"
$Tmp = "C:\Users\joshl\AppData\Local\Temp\opencode"
New-Item -ItemType Directory -Force -Path $Tmp | Out-Null

function Port-Up($p) { (Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1) -ne $null }
function Wait-Port($p, $sec=60) { $d=(Get-Date).AddSeconds($sec); while((Get-Date)-lt $d){ if(Port-Up $p){return $true}; Start-Sleep -Seconds 2 }; return $false }
function Start-Bg($name,$exe,$args,$wd,$log) {
  if (Port-Up ( [int]($args -split ' ' | Where-Object { $_ -match '^\d+$' } | Select-Object -Last 1) ) ) { return }
}

# 1. Ollama
if (-not (Port-Up 11434)) {
  if (Get-Command ollama -ErrorAction SilentlyContinue) { Start-Process -FilePath "ollama" -ArgumentList "serve" -WindowStyle Hidden }
}
[void](Wait-Port 11434 30)

# 2. ComfyUI DirectML
if (-not (Port-Up 8188)) {
  $wd="D:\Comfy-Desktop\ComfyUI (1)\ComfyUI"
  $py="D:\Comfy-Desktop\directml-env\Scripts\python.exe"
  Start-Process -FilePath $py -ArgumentList @("main.py","--directml","--port","8188","--listen","127.0.0.1","--enable-cors-header","*","--disable-all-custom-nodes","--base-directory","D:\Comfy-Desktop\ComfyUI-Shared") -WorkingDirectory $wd -WindowStyle Hidden -RedirectStandardOutput (Join-Path $Tmp "comfy.log") -RedirectStandardError (Join-Path $Tmp "comfy.err.log")
}
[void](Wait-Port 8188 90)

# 3. Image shim
if (-not (Port-Up 42043)) {
  Start-Process -FilePath "node" -ArgumentList "$Root\scripts\image-shim.mjs" -WindowStyle Hidden -RedirectStandardOutput (Join-Path $Tmp "shim.log") -RedirectStandardError (Join-Path $Tmp "shim.err.log")
}
[void](Wait-Port 42043 30)

# 4. Panda router (48710) + forwarder (8765)
$env:PANDA_PIN = "2468"
if (-not (Port-Up 48710)) {
  Start-Process -FilePath "python" -ArgumentList "panda.py" -WorkingDirectory "C:\Users\joshl\panda-router-amd\panda-router-main" -WindowStyle Hidden -RedirectStandardOutput (Join-Path $Tmp "panda.log") -RedirectStandardError (Join-Path $Tmp "panda.err.log")
}
[void](Wait-Port 48710 30)
if (-not (Port-Up 8765)) {
  Start-Process -FilePath "node" -ArgumentList "$Root\scripts\panda-forwarder.mjs" -WindowStyle Hidden -RedirectStandardOutput (Join-Path $Tmp "fwd.log") -RedirectStandardError (Join-Path $Tmp "fwd.err.log")
}
[void](Wait-Port 8765 15)

# 5. Admin cards
if (-not (Port-Up 4320)) {
  Start-Process -FilePath "node" -ArgumentList "$Root\scripts\admin-cards-server.mjs" -WorkingDirectory $Root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $Tmp "admin.log") -RedirectStandardError (Join-Path $Tmp "admin.err.log")
}
[void](Wait-Port 4320 15)

# 6. OmniRoute proxy
if (-not (Port-Up 4318)) {
  Start-Process -FilePath "node" -ArgumentList "$Root\scripts\local-omniroute-proxy.mjs" -WorkingDirectory $Root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $Tmp "proxy.log") -RedirectStandardError (Join-Path $Tmp "proxy.err.log")
}
[void](Wait-Port 4318 15)

# 7. Site
if (-not (Port-Up 4317)) {
  Start-Process -FilePath "node" -ArgumentList "C:\Users\joshl\AppData\Roaming\npm\node_modules\remake\engine\bin\remake.mjs serve --port 4317" -WorkingDirectory $Root\site -WindowStyle Hidden -RedirectStandardOutput (Join-Path $Tmp "site.log") -RedirectStandardError (Join-Path $Tmp "site.err.log")
}
[void](Wait-Port 4317 30)

# Open browser
Start-Process "http://127.0.0.1:4317"
Write-Output "GrinDroid.ai launched. Ports: 4317 site, 11434 chat, 42043 image, 8188 comfy, 48710 panda, 4320 admin, 4318 proxy."
