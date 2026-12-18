# Memory snapshot: finds RAM that is "in use" but belongs to no program (a kernel or driver leak),
# and leftover processes from TTS (audiocpp_cli) or Remotion (headless Chrome, node, ffmpeg).
#
# Run before and after each step, with a label:
#   powershell -ExecutionPolicy Bypass -File scripts\memory-snapshot.ps1 -Label before
#   (generate a voice)        ... -Label after-tts
#   (render a video)          ... -Label after-render
# Each run is added to %TEMP%\memory-snapshots.csv and compared with the run before it.
param([string]$Label = "snapshot")

$GB = 1GB
$os = Get-CimInstance Win32_OperatingSystem
$total = $os.TotalVisibleMemorySize * 1KB
$counters = @{}
(Get-Counter '\Memory\Available Bytes', '\Memory\Pool Nonpaged Bytes', '\Memory\Pool Paged Resident Bytes',
  '\Memory\Modified Page List Bytes', '\Memory\Committed Bytes', '\Memory\System Driver Resident Bytes',
  '\Memory\System Cache Resident Bytes').CounterSamples |
  ForEach-Object { $counters[($_.Path -replace '.*\\', '')] = $_.CookedValue }

$procs = Get-Process
# Private working set: shared DLL pages counted once, unlike adding up WorkingSet64.
$sumWs = (Get-CimInstance Win32_PerfRawData_PerfProc_Process |
  Where-Object { $_.Name -ne '_Total' -and $_.Name -ne 'Idle' } |
  Measure-Object WorkingSetPrivate -Sum).Sum
# Same as Task Manager's "In use" (it leaves out the modified list).
$inUse = $total - $counters['available bytes'] - $counters['modified page list bytes']
$kernel = $counters['pool nonpaged bytes'] + $counters['pool paged resident bytes'] + $counters['system driver resident bytes'] + $counters['system cache resident bytes']
# What is left after programs, kernel pools, drivers and system cache: mostly shared DLL / GPU pages.
# On this PC it is about 3 GB after a restart. Only its GROWTH between runs matters: if it climbs a few GB
# after each TTS or render run and stays up, memory is held where Task Manager shows no program (driver / GPU).
$unexplained = $inUse - $sumWs - $kernel

$watch = 'audiocpp_cli', 'chrome', 'chrome-headless-shell', 'node', 'ffmpeg', 'ffprobe', 'python', 'uv', 'whisper-cli', 'vmmemWSL', 'vmmem'
$left = $procs | Where-Object { $watch -contains $_.Name } | Group-Object Name |
  ForEach-Object { "{0} x{1} ({2:N0} MB)" -f $_.Name, $_.Count, (($_.Group | Measure-Object WorkingSet64 -Sum).Sum / 1MB) }

$row = [pscustomobject]@{
  Time          = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
  Label         = $Label
  InUseGB       = [math]::Round($inUse / $GB, 2)
  ProgramsGB    = [math]::Round($sumWs / $GB, 2)
  NonpagedGB    = [math]::Round($counters['pool nonpaged bytes'] / $GB, 2)
  PagedGB       = [math]::Round($counters['pool paged resident bytes'] / $GB, 2)
  DriversGB     = [math]::Round($counters['system driver resident bytes'] / $GB, 2)
  ModifiedGB    = [math]::Round($counters['modified page list bytes'] / $GB, 2)
  UnexplainedGB = [math]::Round($unexplained / $GB, 2)
  CommittedGB   = [math]::Round($counters['committed bytes'] / $GB, 2)
  Leftovers     = ($left -join '; ')
}

$log = Join-Path $env:TEMP 'memory-snapshots.csv'
$prev = if (Test-Path $log) { Import-Csv $log | Select-Object -Last 1 } else { $null }
$row | Export-Csv $log -Append -NoTypeInformation -Encoding utf8

"`n== $Label  ({0})  of {1:N1} GB RAM" -f $row.Time, ($total / $GB)
foreach ($k in 'InUseGB', 'ProgramsGB', 'NonpagedGB', 'PagedGB', 'DriversGB', 'ModifiedGB', 'UnexplainedGB', 'CommittedGB') {
  $d = if ($prev) { "{0:+0.00;-0.00;0.00}" -f ([double]$row.$k - [double]$prev.$k) } else { '' }
  "{0,-14} {1,7:N2} GB  {2}" -f $k, $row.$k, $d
}
if ($prev) { "(change since '$($prev.Label)' at $($prev.Time))" }
"Leftover processes (audiocpp_cli / chrome-headless-shell / ffmpeg are the pipeline ones; chrome, node, python may be yours): " + $(if ($left) { $left -join '; ' } else { 'none' })
"Top programs:"
$procs | Sort-Object WorkingSet64 -Descending | Select-Object -First 6 |
  ForEach-Object { "  {0,-28} {1,6:N0} MB" -f $_.Name, ($_.WorkingSet64 / 1MB) }
"Log: $log"
