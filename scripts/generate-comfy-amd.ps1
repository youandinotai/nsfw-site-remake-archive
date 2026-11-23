param(
  [int]$Count = 3,
  [string]$Comfy = "http://127.0.0.1:8188",
  [string]$OutDir = "C:\Users\joshl\remakes\selira-ai\site\images\grindroid-cards"
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$neg = "low quality, blurry, bad anatomy, bad hands, extra fingers, extra limbs, deformed, watermark, text, logo, signature, child, minor, underage, teen, schoolgirl, nonconsensual, violence, blood, gore"

$prompts = @(
  "score_9, score_8_up, score_7_up, photorealistic artistic nude portrait of a confident adult woman age 40, mature curvy figure, tasteful boudoir, silk sheets, soft warm studio light, consensual adult subject, 21+ only, detailed skin texture, cinematic, sharp focus",
  "score_9, score_8_up, score_7_up, photorealistic topless artistic portrait of an adult woman age 35, athletic mature body, natural window light, minimalist studio, tasteful confident pose, consensual adult subject, 21+ only, detailed skin, editorial photography",
  "score_9, score_8_up, score_7_up, photorealistic lingerie boudoir portrait of an adult woman age 45, elegant vintage glamour, soft rim light, detailed skin texture, tasteful, consensual adult subject, 21+ only, cinematic portrait"
)

function Submit-Comfy([string]$prompt, [int]$seed, [string]$prefix) {
  $wf = @{
    prompt = @{
      "1" = @{ class_type = "CheckpointLoaderSimple"; inputs = @{ ckpt_name = "ponyDiffusionV6XL_v6StartWithThisOne.safetensors" } }
      "2" = @{ class_type = "CLIPTextEncode"; inputs = @{ clip = @("1", 1); text = $prompt } }
      "3" = @{ class_type = "CLIPTextEncode"; inputs = @{ clip = @("1", 1); text = $neg } }
      "4" = @{ class_type = "EmptyLatentImage"; inputs = @{ width = 768; height = 1024; batch_size = 1 } }
      "5" = @{ class_type = "KSampler"; inputs = @{ model = @("1", 0); positive = @("2", 0); negative = @("3", 0); latent_image = @("4", 0); seed = $seed; steps = 20; cfg = 7; sampler_name = "euler_ancestral"; scheduler = "normal"; denoise = 1 } }
      "6" = @{ class_type = "VAEDecode"; inputs = @{ samples = @("5", 0); vae = @("1", 2) } }
      "7" = @{ class_type = "SaveImage"; inputs = @{ images = @("6", 0); filename_prefix = $prefix } }
    }
    client_id = "grindroid-amd"
  }
  $body = $wf | ConvertTo-Json -Depth 10
  $r = Invoke-RestMethod -Uri "$Comfy/prompt" -Method Post -ContentType "application/json" -Body $body -TimeoutSec 30
  return $r.prompt_id
}

$jobs = @()
for ($i = 0; $i -lt $Count; $i++) {
  $seed = 2100 + $i * 17
  $prefix = "grindroid_nsfw_amd_$($i + 1)"
  $id = Submit-Comfy -prompt $prompts[$i % $prompts.Count] -seed $seed -prefix $prefix
  $jobs += [pscustomobject]@{ Index = $i + 1; Id = $id; Prefix = $prefix; Seed = $seed }
  Write-Output "queued $($i + 1): $id"
}

$deadline = (Get-Date).AddMinutes(30)
$remaining = $jobs.Count
while ((Get-Date) -lt $deadline -and $remaining -gt 0) {
  Start-Sleep -Seconds 10
  foreach ($j in $jobs) {
    if ($j.Done) { continue }
    $h = Invoke-RestMethod -Uri "$Comfy/history/$($j.Id)" -TimeoutSec 10
    if ($h.PSObject.Properties.Name.Count -gt 0) {
      $img = $h.$($j.Id).outputs."7".images[0]
      $src = Join-Path "D:\Comfy-Desktop\ComfyUI-Shared\output" $img.filename
      $dst = Join-Path $OutDir "nsfw-amd-$($j.Index).png"
      Copy-Item $src $dst -Force
      $j | Add-Member -NotePropertyName Done -NotePropertyValue $true -Force
      $j | Add-Member -NotePropertyName File -NotePropertyValue $dst -Force
      $remaining--
      Write-Output "done $($j.Index): $dst"
    }
  }
}

$jobs | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $OutDir "nsfw-amd-report.json") -Encoding UTF8
Write-Output "REPORT: $(Join-Path $OutDir 'nsfw-amd-report.json')"
Get-ChildItem $OutDir -Filter "nsfw-amd-*.png" | Select-Object Name, Length
