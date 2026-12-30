@echo off
rem Karosh System: lets the "Open Folder" button open a shoot folder in Windows File Explorer.
rem Run once on each computer. No administrator rights needed. Run with "remove" to undo.
rem It only adds a "karosh-folder:" link for this Windows user, and that link can only open existing folders.
setlocal
set "KS_SRC=%~f0"
set "KS_ARG=%~1"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:KS_SRC,[Text.Encoding]::UTF8); $m='#==='+'SETUP==='; Invoke-Expression $t.Substring($t.IndexOf($m))"
echo.
pause
exit /b

#===SETUP===
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'KaroshSystem'
$file = Join-Path $dir 'open-folder.ps1'
$key = 'HKCU:\Software\Classes\karosh-folder'
if ($env:KS_ARG -eq 'remove') {
  if (Test-Path $key) { Remove-Item $key -Recurse }
  foreach ($x in $file, (Join-Path $dir 'places.txt')) { if (Test-Path -LiteralPath $x) { Remove-Item -LiteralPath $x } }
  Write-Host 'Karosh System: removed.'
  return
}
$code = @'
param([string]$u)
$p = ''; $f = ''; $days = @((Get-Date))
if ($u -match '^karosh-folder:/*open/?\?(p|f)=([^&#]+)(?:&d=(\d{4}-\d\d-\d\d))?$') {
  $v = [Uri]::UnescapeDataString($Matches[2]).Replace('/', '\')
  if ($Matches[3]) { try { $days = @([datetime]::ParseExact($Matches[3], 'yyyy-MM-dd', [Globalization.CultureInfo]::InvariantCulture)) + $days } catch {} }
  if ($Matches[1] -eq 'p') { $p = $v } else { $f = $v }
}
if ("$p$f" -match '(^|\\)\.\.?(\\|$)') { exit 1 }
$known = Join-Path $PSScriptRoot 'places.txt'
$places = @(if (Test-Path -LiteralPath $known) { Get-Content -LiteralPath $known -Encoding UTF8 })
function Find-Shoot($f) {
  $roots = @([IO.DriveInfo]::GetDrives() | Where-Object { $_.IsReady -and $_.DriveType -ne 'CDRom' } | ForEach-Object { $_.RootDirectory.FullName })
  # 1. where the last ones were found, 2. year\month\day of the shoot and of today, 3. all folders, five levels deep
  foreach ($d in $places) { if ([IO.Directory]::Exists([IO.Path]::Combine($d, $f))) { return $d } }
  foreach ($r in $roots) { foreach ($t in $days) { $y = [IO.Path]::Combine($r, "$($t.Year)")
    foreach ($d in @($r, $y)) { if ([IO.Directory]::Exists([IO.Path]::Combine($d, $f))) { return $d } }
    foreach ($m in @("$($t.Month)", $t.ToString('MM')) | Select-Object -Unique) { $md = [IO.Path]::Combine($y, $m)
      foreach ($d in @($md) + @(@("$($t.Day)", $t.ToString('dd')) | Select-Object -Unique | ForEach-Object { [IO.Path]::Combine($md, $_) })) { if ([IO.Directory]::Exists([IO.Path]::Combine($d, $f))) { return $d } } } } }
  $skip = '^(Windows|Program Files.*|ProgramData|AppData|\$.*|System Volume Information|Recovery|node_modules|processed|unprocessed|\d{4}-\d\d-\d\d .*)$'
  $end = (Get-Date).AddSeconds(25); $level = $roots
  for ($n = 0; $n -lt 5; $n++) { $next = New-Object Collections.Generic.List[string]
    foreach ($d in $level) { if ((Get-Date) -gt $end) { return }
      try { foreach ($s in [IO.Directory]::GetDirectories($d)) { if ([IO.Path]::GetFileName($s) -match $skip) { continue }; if ([IO.Directory]::Exists([IO.Path]::Combine($s, $f))) { return $s }; $next.Add($s) } } catch {} }
    $level = $next }
}
if ($f -and $f -notmatch '["<>|?*:\x00-\x1f]' -and $f -notmatch '^\\') {
  $d = Find-Shoot $f
  if ($d) { $p = [IO.Path]::Combine($d, $f); try { @(@($d) + @($places | Where-Object { $_ -ne $d }) | Select-Object -First 20) | Set-Content -LiteralPath $known -Encoding UTF8 } catch {} }
}
elseif ($p -notmatch '^[A-Za-z]:\\[^"<>|?*:\x00-\x1f]*$') { exit 1 }
elseif (-not (Test-Path -LiteralPath $p -PathType Container)) {
  # the address is out of date or wrong: look for the last two names
  $s = @($p.Substring(3).Split('\') | Where-Object { $_ })
  if ($s.Count -ge 2) { $t = $s[-2] + '\' + $s[-1]; $d = Find-Shoot $t; if ($d) { $p = [IO.Path]::Combine($d, $t) } }
}
if ($p -and (Test-Path -LiteralPath $p -PathType Container)) { Invoke-Item -LiteralPath $p; exit 0 }
Add-Type -AssemblyName System.Windows.Forms
[void][Windows.Forms.MessageBox]::Show("This folder was not found on this computer:`n$p$f`n`nئەم فۆڵدەرە لەسەر ئەم کۆمپیتەرە نەدۆزرایەوە.", 'Karosh System')
exit 2
'@
[void][IO.Directory]::CreateDirectory($dir)
[IO.File]::WriteAllText($file, $code, (New-Object Text.UTF8Encoding($true)))
$ps = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
[void](New-Item "$key\shell\open\command" -Force)
Set-Item $key 'URL:Karosh System folder'
Set-ItemProperty $key 'URL Protocol' ''
Set-Item "$key\shell\open\command" ('"{0}" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "{1}" "%1"' -f $ps, $file)
# tell programs that are already running (Edge) about the new link, so they need no restart
try { (Add-Type -Namespace Karosh -Name Shell -PassThru -MemberDefinition '[DllImport("shell32.dll")] public static extern void SHChangeNotify(int id, uint flags, IntPtr a, IntPtr b);')::SHChangeNotify(0x08000000, 0, [IntPtr]::Zero, [IntPtr]::Zero) } catch {}
Write-Host ''
Write-Host '  Karosh System: done. Go back to the program and press Open Folder.' -ForegroundColor Green
