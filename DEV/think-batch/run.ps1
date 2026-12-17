param([int]$First=4,[int]$Last=23)
$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '../..')
$lock=[IO.File]::Open((Join-Path $PSScriptRoot 'batch.lock'),'OpenOrCreate','ReadWrite','None')
function Invoke-Step([string]$program,[string[]]$arguments,[int]$rest=0){
 $line="$(Get-Date -Format s) $name $program $arguments"
 Add-Content DEV/think-batch/progress.log $line
 & $program @arguments
 $code=$LASTEXITCODE
 if($rest){Start-Sleep -Seconds $rest}
 if($code){throw "exit $code $program $arguments"}
}
try {
 foreach($i in $First..$Last){
 $prefix='{0:D2}-' -f $i
 $dir=Get-ChildItem projects/explainer -Directory -Filter "$prefix*" | Where-Object {Test-Path (Join-Path $_.FullName 'batch.json')} | Select-Object -First 1
 if(!$dir){throw "Missing $i"}
 $name=$dir.Name
 $d=$dir.FullName
 try{
 if(Test-Path "$d/publishing/en/thumbnail.png"){continue}
 if(!(Test-Path "$d/voice.wav")){
 Invoke-Step pnpm @('video','voices',$name) 16
 Invoke-Step pnpm @('video','voice-pick',$name,'wendy=1')
 }
 if(!(Test-Path "$d/build/brief.md")){Invoke-Step pnpm @('video','plan',$name,'--skip-enhance') 16}
 Invoke-Step node @('pipeline/check-word-times.mjs',$name)
 if($i -ne 4 -or !(Test-Path "$d/out/check-shorts.md")){
 Invoke-Step node @('DEV/think-batch/direct.cjs',$name)
 Invoke-Step pnpm @('video','validate',$name)
 Invoke-Step pnpm @('video','check',$name,'--format','shorts') 16
 }
 if(!(Test-Path "$d/out/final-pass.md") -or !(Test-Path "$d/out/$name-shorts.mp4")){
 Invoke-Step pnpm @('video','make',$name,'--format','shorts','--skip-enhance') 16
 }
 Invoke-Step node @('DEV/think-batch/publish.cjs',$name)
 Add-Content DEV/think-batch/progress.log "$(Get-Date -Format s) $name packaged"
 }catch{Add-Content DEV/think-batch/progress.log "$(Get-Date -Format s) $name ERROR $_";Start-Sleep -Seconds 16}
 }
}finally{$lock.Dispose()}
Add-Content DEV/think-batch/progress.log "$(Get-Date -Format s) queue ended"
