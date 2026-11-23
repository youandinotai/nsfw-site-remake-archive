# Trolly.ai local bootstrap (ports/services for remake + integrations)
# Usage: powershell -ExecutionPolicy Bypass -File .\scripts\bootstrap-local.ps1
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot

function Test-Port([int]$port) {
  try { return [bool](Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) } catch { return $false }
}

Write-Host "[trolly] bootstrap starting from $root"

# 1) Static remake site (default 4317)
if (-not (Test-Port 4317)) {
  if (Get-Command remake -ErrorAction SilentlyContinue) {
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c","remake serve --port 4317" -WorkingDirectory $root -WindowStyle Hidden
    Write-Host "[trolly] started remake serve on 4317"
  } else {
    Write-Host "[trolly] remake CLI not on PATH; serve site manually (port 4317 expected by config)"
  }
} else { Write-Host "[trolly] port 4317 already listening" }

# 2) OmniRoute (OpenAI-compatible router/agents) - expected 20128
if (-not (Test-Port 20128)) {
  $omni = "D:\Trolly\omniroute"
  $node = "C:\Program Files\nodejs\node.exe"
  $bin = Join-Path $omni "node_modules\.bin\omniroute.cmd"
  if ((Test-Path $bin) -and (Test-Path $node)) {
    $env:DATA_DIR = "$omni\data"; $env:OMNIROUTE_DATA_DIR = "$omni\data"
    $env:HOST = '127.0.0.1'; $env:OMNIROUTE_SERVER_HOST = '127.0.0.1'; $env:PORT = '20128'
    Start-Process -FilePath $node -ArgumentList $bin,'serve','--port','20128','--no-open' -WorkingDirectory $omni -WindowStyle Hidden
    Write-Host "[trolly] started OmniRoute on 127.0.0.1:20128"
  } else {
    Write-Host "[trolly] OmniRoute not found at $omni (skipped)"
  }
} else { Write-Host "[trolly] port 20128 already listening" }

# 3) Ollama (local models) - expected 11434 (usually a service/startup app)
if (-not (Test-Port 11434)) {
  $ollama = Get-Command ollama -ErrorAction SilentlyContinue
  if ($ollama) { Start-Process -FilePath $ollama.Source -ArgumentList 'serve' -WindowStyle Hidden; Write-Host "[trolly] started ollama serve" }
  else { Write-Host "[trolly] ollama not on PATH (skipped)" }
} else { Write-Host "[trolly] port 11434 already listening (Ollama)" }

# 4) Panda router (optional) - expected 48710
if (-not (Test-Port 48710)) {
  $pandaExe = "D:\Trolly\panda-router\.venv\Scripts\panda-router-serve.exe"
  if (Test-Path $pandaExe) {
    Start-Process -FilePath $pandaExe -ArgumentList '--host','127.0.0.1','--port','48710','--artifacts','D:\Trolly\panda-router\artifacts\panda-router-v4','--db','D:\Trolly\data\panda\router.sqlite' -WorkingDirectory 'D:\Trolly\panda-router' -WindowStyle Hidden
    Write-Host "[trolly] started Panda router on 48710"
  }
} else { Write-Host "[trolly] port 48710 already listening" }

# 5) Optional image backends (best-effort; often managed by Pinokio)
foreach ($p in 42043,8188,7860) { if (Test-Port $p) { Write-Host "[trolly] image/backend port $p is listening" } }
Write-Host "[trolly] bootstrap complete. Site: http://127.0.0.1:4317  OmniRoute: http://127.0.0.1:20128  Ollama: http://127.0.0.1:11434"
